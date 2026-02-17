import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DOWNLOADS_DIR = path.resolve(__dirname, "../../downloads");
export const TRANSFER_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
export const MAX_HTTP_BUFFER_SIZE = 1e7; // 10 MB
export const SOCKET_PING_TIMEOUT = 30000;
export const SOCKET_PING_INTERVAL = 10000;
