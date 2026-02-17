import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { downloadRouter } from "./routes/download.js";
import { registerSocketHandlers } from "./socket/handler.js";
import { clientRegistry } from "./registry/clientRegistry.js";

const PORT = process.env.PORT || 3100;

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  maxHttpBufferSize: 1e7,
  pingTimeout: 30000,
  pingInterval: 10000,
});

app.set("io", io);
app.set("clientRegistry", clientRegistry);

app.use("/api", downloadRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

await registerSocketHandlers(io, clientRegistry);

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
