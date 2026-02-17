const clientId = process.argv[2];
const serverUrl = process.argv[3] || "http://localhost:3000";

if (!clientId) {
  console.error("Usage: node cli.js <clientId> [serverUrl]");
  process.exit(1);
}

console.log(`Requesting download from client '${clientId}' via ${serverUrl}...`);

const res = await fetch(`${serverUrl}/api/download/${clientId}`);
const body = await res.json();

if (res.ok) {
  console.log("Download succeeded:", body);
} else {
  console.error("Download failed:", body);
  process.exit(1);
}
