import { streamFile } from "../utils/fileStreamer.js";
import path from "node:path";
import os from "node:os";

const FILE_PATH =
  process.env.FILE_PATH || path.join(os.homedir(), "file_to_download.txt");

export async function handleDownloadRequest(socket, { transferId }) {
  console.log(`Received download request: ${transferId}`);

  try {
    await streamFile(socket, transferId, FILE_PATH);
  } catch (err) {
    console.error(`Download failed: ${err.message}`);
    socket.emit("file-error", { transferId, message: err.message });
  }
}
