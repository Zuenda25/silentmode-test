import { createWriteStream } from "node:fs";
import path from "node:path";
import os from "node:os";

const filePath = path.join(os.homedir(), "file_to_download.txt");
const TARGET_SIZE = 100 * 1024 * 1024; // 100 MB
const CHUNK = "A".repeat(1024); // 1 KB of repeated characters

const stream = createWriteStream(filePath);
let written = 0;

function write() {
  let ok = true;
  while (written < TARGET_SIZE && ok) {
    ok = stream.write(CHUNK);
    written += CHUNK.length;
  }
  if (written < TARGET_SIZE) {
    stream.once("drain", write);
  } else {
    stream.end(() => {
      console.log(
        `Generated ${(written / 1024 / 1024).toFixed(2)} MB file at ${filePath}`
      );
    });
  }
}

write();
