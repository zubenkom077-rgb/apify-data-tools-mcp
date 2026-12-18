#!/usr/bin/env node
// stdio transport (default) + optional Streamable-HTTP-ish transport (--http).
// Zero dependencies: Node >= 18 only. Logs go to stderr; stdout is protocol-only.
import readline from "node:readline";
import http from "node:http";
import { createHandler } from "./server.js";

const handle = createHandler();
const useHttp = process.argv.includes("--http") || process.env.MCP_TRANSPORT === "http";

if (useHttp) {
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || "127.0.0.1";
  // Optional shared secret for self-hosting: if MCP_AUTH_TOKEN is set, require it.
  // NOTE: a public deployment would spend the OWNER's Apify balance — see README.
  const auth = process.env.MCP_AUTH_TOKEN;
  const server = http.createServer(async (req, res) => {
    const send = (code, obj) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(obj === undefined ? "" : JSON.stringify(obj));
    };
    if (req.url === "/health") return send(200, { ok: true });
    if (req.method !== "POST" || !req.url.startsWith("/mcp")) return send(404, { error: "POST /mcp only" });
    if (auth && req.headers.authorization !== `Bearer ${auth}`) return send(401, { error: "unauthorized" });
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 1_000_000) return send(413, { error: "too large" }); }
    let parsed;
    try { parsed = JSON.parse(body); } catch { return send(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
    const out = await handle(parsed);
    if (out === null) return send(202);
    return send(200, out);
  });
  server.listen(port, host, () => console.error(`apify-data-tools-mcp http://${host}:${port}/mcp`));
} else {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let req;
    try { req = JSON.parse(line); }
    catch {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n");
      return;
    }
    const out = await handle(req);
    if (out !== null) process.stdout.write(JSON.stringify(out) + "\n");
  });
}
