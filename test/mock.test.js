import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHandler } from "../src/server.js";

// Mock Apify: records the call, returns 2 fake rows. No network, no real token.
function mockFetch(calls) {
  return async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, text: async () => JSON.stringify([{ fake: 1 }, { fake: 2 }]) };
  };
}

test("initialize + tools/list exposes exactly 5 tools", async () => {
  const h = createHandler({ token: "test-token", fetchImpl: mockFetch([]) });
  const init = await h({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } });
  assert.equal(init.result.protocolVersion, "2024-11-05");
  assert.equal(init.result.serverInfo.name, "apify-data-tools-mcp");
  const list = await h({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepEqual(list.result.tools.map(t => t.name), [
    "search_eu_tenders", "get_gpu_cloud_pricing", "check_ai_pricing",
    "search_czech_companies", "search_sec_edgar_filings"]);
  for (const t of list.result.tools) assert.equal(t.inputSchema.type, "object");
});

test("tools/call hits the right Actor, token in header only", async () => {
  const calls = [];
  const h = createHandler({ token: "test-token", fetchImpl: mockFetch(calls) });
  const r = await h({ jsonrpc: "2.0", id: 3, method: "tools/call",
    params: { name: "search_eu_tenders", arguments: { countries: ["SVK"], limit: 5 } } });
  assert.equal(r.result.isError, false);
  assert.equal(r.result.structuredContent.count, 2);
  assert.match(calls[0].url, /\/v2\/acts\/nYJr50ok3DeXqzUts\/run-sync-get-dataset-items/);
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-token");
  assert.ok(!calls[0].url.includes("test-token"), "token must not be in URL");
  assert.deepEqual(JSON.parse(calls[0].init.body), { countries: ["SVK"], limit: 5 });
});

test("missing token / missing required arg / unknown tool are clean errors", async () => {
  const noTok = createHandler({ token: "", fetchImpl: mockFetch([]) });
  // token:"" is falsy -> falls back to env; ensure env is unset for this check
  const saved = process.env.APIFY_TOKEN; delete process.env.APIFY_TOKEN;
  const r1 = await noTok({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_gpu_cloud_pricing", arguments: {} } });
  assert.equal(r1.result.isError, true); assert.match(r1.result.content[0].text, /APIFY_TOKEN/);
  if (saved) process.env.APIFY_TOKEN = saved;
  const h = createHandler({ token: "t", fetchImpl: mockFetch([]) });
  const r2 = await h({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "search_czech_companies", arguments: {} } });
  assert.equal(r2.result.isError, true); assert.match(r2.result.content[0].text, /queries/);
  const r3 = await h({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "nope", arguments: {} } });
  assert.equal(r3.error.code, -32602);
});

test("stdio transport end-to-end (spawn, initialize, tools/list)", async () => {
  const child = spawn(process.execPath, ["src/index.js"], { cwd: new URL("..", import.meta.url).pathname });
  const lines = [];
  child.stdout.setEncoding("utf8");
  const done = new Promise((resolve) => {
    let buf = "";
    child.stdout.on("data", (d) => { buf += d; const parts = buf.split("\n"); buf = parts.pop();
      for (const p of parts) if (p.trim()) lines.push(JSON.parse(p));
      if (lines.length >= 2) resolve(); });
  });
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  await done; child.kill();
  assert.equal(lines[0].result.serverInfo.name, "apify-data-tools-mcp");
  assert.equal(lines[1].result.tools.length, 5);
});
