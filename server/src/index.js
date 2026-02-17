import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";

import { downloadRouter } from "./routes/download.js";
import { registerSocketHandlers } from "./socket/handler.js";
import { clientRegistry } from "./registry/clientRegistry.js";
import { success } from "./utils/response.js";
import {
  MAX_HTTP_BUFFER_SIZE,
  SOCKET_PING_TIMEOUT,
  SOCKET_PING_INTERVAL,
} from "./utils/constants.js";

const PORT = process.env.PORT || 3100;

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  maxHttpBufferSize: MAX_HTTP_BUFFER_SIZE,
  pingTimeout: SOCKET_PING_TIMEOUT,
  pingInterval: SOCKET_PING_INTERVAL,
});

app.set("io", io);
app.set("clientRegistry", clientRegistry);

app.use("/api", downloadRouter);

app.get("/health", (_req, res) => {
  return success(res, "Server is healthy", {
    connectedClients: clientRegistry.getAll().length,
  });
});

await registerSocketHandlers(io, clientRegistry);

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
