class ClientRegistry {
  constructor() {
    this.clients = new Map();
    this.pendingDownloads = new Map();
  }

  register(clientId, socket) {
    this.clients.set(clientId, {
      socketId: socket.id,
      socket,
      connectedAt: new Date(),
    });
    console.log(`Client registered: ${clientId} (socket ${socket.id})`);
  }

  unregister(clientId) {
    this.clients.delete(clientId);
    console.log(`Client unregistered: ${clientId}`);
  }

  get(clientId) {
    return this.clients.get(clientId);
  }

  getAll() {
    return Array.from(this.clients.keys());
  }

  isConnected(clientId) {
    return this.clients.has(clientId);
  }
}

export const clientRegistry = new ClientRegistry();
