// Zero-dependency webhook echo + health service.
// Deploy target: Belmo always-on slot (first choice), Railway/Unbroker sleeping service (fallback).
// Routes: GET /health, GET / , ANY /echo (returns method, path, headers subset, body up to 64 KB)
const http = require("http");
const port = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  const send = (code, obj) => {
    const body = JSON.stringify(obj);
    res.writeHead(code, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
    res.end(body);
  };
  if (req.url === "/health") return send(200, { ok: true, service: "satira-webhook-echo", ts: new Date().toISOString() });
  if (req.url === "/") return send(200, { service: "satira-webhook-echo", routes: ["/health", "/echo"] });
  if (req.url.startsWith("/echo")) {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size <= 65536) chunks.push(c); });
    req.on("end", () => send(200, {
      method: req.method, path: req.url,
      contentType: req.headers["content-type"] || null,
      bodyBytes: size, body: Buffer.concat(chunks).toString("utf8").slice(0, 4096),
      ts: new Date().toISOString(),
    }));
    return;
  }
  send(404, { error: "not found" });
});
server.listen(port, "0.0.0.0", () => console.log("listening on", port));
