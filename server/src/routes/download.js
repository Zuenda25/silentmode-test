import { Router } from "express";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { DOWNLOADS_DIR, TRANSFER_TIMEOUT_MS } from "../utils/constants.js";
import { success, error } from "../utils/response.js";

export const downloadRouter = Router();

downloadRouter.get("/download/:clientId", async (req, res) => {
  const { clientId } = req.params;
  const registry = req.app.get("clientRegistry");

  const clientEntry = registry.get(clientId);
  if (!clientEntry) {
    return error(res, `Client '${clientId}' is not connected`, 404, {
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
    }, TRANSFER_TIMEOUT_MS);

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
    return success(res, `File downloaded from client '${clientId}'`, {
      filePath: result.filePath,
      chunks: result.chunksReceived,
      checksum: result.checksum,
    });
  } catch (err) {
    return error(res, err.message);
  }
});

downloadRouter.get("/clients", (req, res) => {
  const registry = req.app.get("clientRegistry");
  return success(res, "Connected clients retrieved", {
    clients: registry.getAll(),
  });
});
