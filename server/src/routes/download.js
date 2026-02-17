import { Router } from "express";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOWNLOADS_DIR = path.resolve(__dirname, "../../downloads");

export const downloadRouter = Router();

downloadRouter.get("/download/:clientId", async (req, res) => {
  const { clientId } = req.params;
  const registry = req.app.get("clientRegistry");

  const clientEntry = registry.get(clientId);
  if (!clientEntry) {
    return res.status(404).json({
      error: `Client '${clientId}' is not connected`,
      connectedClients: registry.getAll(),
    });
  }

  const transferId = randomUUID();
  const fileName = `${clientId}_${Date.now()}.txt`;
  const filePath = path.join(DOWNLOADS_DIR, fileName);

  await mkdir(DOWNLOADS_DIR, { recursive: true });
  const writeStream = createWriteStream(filePath);

  const transferPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      writeStream.destroy();
      registry.pendingDownloads.delete(transferId);
      reject(new Error("Transfer timed out after 5 minutes"));
    }, 5 * 60 * 1000);

    registry.pendingDownloads.set(transferId, {
      resolve: (result) => {
        clearTimeout(timeout);
        resolve(result);
      },
      reject: (err) => {
        clearTimeout(timeout);
        reject(err);
      },
      writeStream,
      filePath,
      clientId,
      chunksReceived: 0,
    });
  });

  clientEntry.socket.emit("download-request", { transferId });

  try {
    const result = await transferPromise;
    res.json({
      success: true,
      message: `File downloaded from client '${clientId}'`,
      filePath: result.filePath,
      chunks: result.chunksReceived,
      checksum: result.checksum,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

downloadRouter.get("/clients", (req, res) => {
  const registry = req.app.get("clientRegistry");
  res.json({ clients: registry.getAll() });
});
