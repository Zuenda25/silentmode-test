import express from "express";
import { io } from "socket.io-client";

import { handleDownloadRequest } from "./handlers/downloadHandler.js";

const SERVER_URL = process.env.SERVER_URL || "http://localhost:3100";
const CLIENT_ID = process.env.CLIENT_ID || `client-${Date.now()}`;
const CLIENT_PORT = process.env.CLIENT_PORT || 3200;

// Socket.io connection to server
const socket = io(SERVER_URL, {
  auth: { clientId: CLIENT_ID },
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 30000,
  timeout: 20000,
});

socket.on("connect", () => {
  console.log(
    `Connected to server as '${CLIENT_ID}' (socket: ${socket.id})`
  );
});

socket.on("disconnect", (reason) => {
  console.log(`Disconnected: ${reason}. Will auto-reconnect...`);
});

socket.on("connect_error", (err) => {
  console.error(`Connection error: ${err.message}. Retrying...`);
});

socket.on("download-request", (payload) => {
  handleDownloadRequest(socket, payload);
});

// Express health server
const app = express();

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "Client is healthy",
    data: {
      clientId: CLIENT_ID,
      connectedToServer: socket.connected,
    },
  });
});

app.listen(CLIENT_PORT, () => {
  console.log(`Client health server listening on port ${CLIENT_PORT}`);
});

console.log(`Client '${CLIENT_ID}' starting, connecting to ${SERVER_URL}...`);
