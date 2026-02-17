# Cloud-to-Client File Download System

A system where a cloud-hosted server can download files from on-premise clients deployed in private local networks. Clients are not directly accessible from the public internet -- instead, they establish a persistent WebSocket connection outward to the server, enabling the server to request file transfers on demand.

## Architecture

```
Client (private network) --[socket.io]--> Server (cloud)
                         <--"download-request"--
                         --"file-chunk" x ~1600-->
                         --"file-complete"------->
```

- **Clients** connect outward to the server via socket.io (auto-reconnect with exponential backoff)
- **Server** sends a download command through the open WebSocket when triggered via REST API or CLI
- **Files** are streamed in 64KB chunks with SHA-256 checksum verification
- Peak memory usage stays under 5MB per side regardless of file size

## Tech Stack

- Server: Node.js 24 with Express 5 + socket.io
- Client: Node.js 24 with Express 5 + socket.io-client

## Project Structure

```
server/
  .env.example                # Example environment variables
  src/
    index.js                  # Express + socket.io server entry point (port 3100)
    routes/download.js        # GET /api/download/:clientId, GET /api/clients
    socket/handler.js         # Socket event handlers for file transfer
    registry/clientRegistry.js  # In-memory connected client tracking
  cli.js                      # CLI to trigger downloads
  downloads/                  # Received files

client/
  .env.example                # Example environment variables
  src/
    index.js                  # Express health server (port 3200) + socket.io client
    handlers/downloadHandler.js # Handles download requests from server
    utils/fileStreamer.js      # Chunked file streaming with backpressure
  scripts/
    generate-test-file.js     # Generates ~100MB test file
```

## Getting Started

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables

Each component includes a `.env.example` file. Copy it to `.env` and adjust values as needed:

```bash
# Server
cp server/.env.example server/.env

# Client
cp client/.env.example client/.env
```

The `.env` files are loaded automatically via `--env-file` on `npm start`. They are git-ignored to keep secrets and local overrides out of version control.

### 3. Generate the test file

```bash
cd client && npm run generate-file
```

This creates a ~100MB file at `$HOME/file_to_download.txt`.

### 4. Start the server

```bash
cd server && npm start
```

### 5. Start a client

```bash
cd client && npm start
```

The client reads `CLIENT_ID`, `SERVER_URL`, and `CLIENT_PORT` from its `.env` file.

## Usage

### REST API

**List connected clients:**

```bash
curl http://localhost:3100/api/clients
```

**Download file from a client:**

```bash
curl http://localhost:3100/api/download/restaurant-01
```

### CLI

```bash
cd server && node cli.js restaurant-01
# or with a custom server URL
node cli.js restaurant-01 http://localhost:3100
```

### Health Checks

```bash
# Server
curl http://localhost:3100/health

# Client
curl http://localhost:3200/health
```

## Configuration

| Variable | Component | Default | Description |
|---|---|---|---|
| `PORT` | Server | `3100` | Server HTTP/WebSocket port |
| `CLIENT_ID` | Client | `client-<timestamp>` | Unique identifier for the client |
| `CLIENT_PORT` | Client | `3200` | Client health endpoint port |
| `SERVER_URL` | Client | `http://localhost:3100` | Server URL to connect to |
| `FILE_PATH` | Client | `$HOME/file_to_download.txt` | Path to the file to serve |

## Error Handling

| Scenario | Response |
|---|---|
| Client not connected | 404 with list of connected clients |
| File not found on client | 500 with error message |
| Client disconnects mid-transfer | 500 with disconnect error |
| Transfer exceeds 5 minutes | 500 with timeout error |
