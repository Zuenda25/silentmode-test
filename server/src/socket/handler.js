import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOWNLOADS_DIR = path.resolve(__dirname, "../../downloads");

export async function registerSocketHandlers(io, registry) {
  await mkdir(DOWNLOADS_DIR, { recursive: true });

  io.on("connection", (socket) => {
    const clientId = socket.handshake.auth?.clientId;

    if (!clientId) {
      console.warn("Connection rejected: no clientId provided");
      socket.disconnect(true);
      return;
    }

    registry.register(clientId, socket);

    socket.on("file-chunk", ({ transferId, _index, data }) => {
      const pending = registry.pendingDownloads.get(transferId);
      if (!pending) {
        return;
      }

      pending.writeStream.write(data);
      pending.chunksReceived++;
    });

    socket.on("file-complete", ({ transferId, totalChunks, checksum }) => {
      const pending = registry.pendingDownloads.get(transferId);
      if (!pending) {
        return;
      }

      pending.writeStream.end(() => {
        registry.pendingDownloads.delete(transferId);
        pending.resolve({
          filePath: pending.filePath,
          chunksReceived: pending.chunksReceived,
          totalChunks,
          checksum,
        });
      });
    });

    socket.on("file-error", ({ transferId, message }) => {
      const pending = registry.pendingDownloads.get(transferId);
      if (!pending) {
        return;
      }

      pending.writeStream.destroy();
      registry.pendingDownloads.delete(transferId);
      pending.reject(new Error(`Client error: ${message}`));
    });

    socket.on("disconnect", (_reason) => {
      registry.unregister(clientId);

      for (const [transferId, pending] of registry.pendingDownloads) {
        if (pending.clientId === clientId) {
          pending.writeStream.destroy();
          registry.pendingDownloads.delete(transferId);
          pending.reject(
            new Error(`Client ${clientId} disconnected during transfer`)
          );
        }
      }
    });
  });
}
