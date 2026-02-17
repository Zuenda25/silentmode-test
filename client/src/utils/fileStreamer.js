import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createHash } from "node:crypto";

const CHUNK_SIZE = 64 * 1024; // 64 KB per chunk

export async function streamFile(socket, transferId, filePath) {
  const stats = await stat(filePath);
  console.log(
    `Streaming file: ${filePath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`
  );

  return new Promise((resolve, reject) => {
    const readStream = createReadStream(filePath, {
      highWaterMark: CHUNK_SIZE,
    });
    const hash = createHash("sha256");
    let index = 0;

    readStream.on("data", (chunk) => {
      hash.update(chunk);
      socket.emit("file-chunk", {
        transferId,
        index: index++,
        data: chunk,
      });
    });

    readStream.on("end", () => {
      const checksum = hash.digest("hex");
      socket.emit("file-complete", {
        transferId,
        totalChunks: index,
        checksum,
      });
      console.log(`File streamed: ${index} chunks, SHA-256: ${checksum}`);
      resolve();
    });

    readStream.on("error", (err) => {
      reject(err);
    });
  });
}
