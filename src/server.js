import { publicToolList, findTool } from "./tools.js";
import { runActor } from "./apify.js";

export const SERVER_INFO = { name: "apify-data-tools-mcp", title: "Apify Data Tools", version: "0.1.0" };
const SUPPORTED = ["2025-03-26", "2024-11-05"];

// Pure JSON-RPC handler: one request object in, one response object (or null
// for notifications) out. Shared by stdio and HTTP transports; unit-testable
// with a mock fetch, no network, no real token.
export function createHandler(opts = {}) {
  return async function handle(req) {
    if (!req || req.jsonrpc !== "2.0" || typeof req.method !== "string") {
      return err(req?.id ?? null, -32600, "Invalid Request");
    }
    const { id, method, params = {} } = req;
    const isNotification = id === undefined || id === null;
    try {
      switch (method) {
        case "initialize": {
          const wanted = params.protocolVersion;
          return ok(id, {
            protocolVersion: SUPPORTED.includes(wanted) ? wanted : SUPPORTED[0],
            capabilities: { tools: { listChanged: false } },
            serverInfo: SERVER_INFO,
            instructions:
              "Five live-data tools backed by Apify Actors. Each call runs the Actor on the " +
              "caller's own Apify account (APIFY_TOKEN) and may incur that Actor's pay-per-event " +
              "charge per result row. Keep limits small unless the user asks for more."
          });
        }
        case "notifications/initialized":
        case "notifications/cancelled":
          return null;
        case "ping":
          return ok(id, {});
        case "tools/list":
          return ok(id, { tools: publicToolList() });
        case "tools/call": {
          const tool = findTool(params.name);
          if (!tool) return err(id, -32602, `Unknown tool: ${params.name}`);
          const args = params.arguments ?? {};
          const missing = (tool.inputSchema.required ?? []).filter(
            (k) => args[k] === undefined || (Array.isArray(args[k]) && args[k].length === 0));
          if (missing.length) {
            return toolError(id, `Missing required argument(s): ${missing.join(", ")}`);
          }
          try {
            const rows = await runActor(tool, args, opts);
            return ok(id, {
              content: [{ type: "text", text: JSON.stringify({ actor: tool.actorName, count: rows.length, rows }, null, 2) }],
              structuredContent: { actor: tool.actorName, count: rows.length, rows },
              isError: false
            });
          } catch (e) {
            return toolError(id, String(e.message || e));
          }
        }
        default:
          return isNotification ? null : err(id, -32601, `Method not found: ${method}`);
      }
    } catch (e) {
      return isNotification ? null : err(id, -32603, `Internal error: ${e.message || e}`);
    }
  };
}
const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const err = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
const toolError = (id, text) => ok(id, { content: [{ type: "text", text }], isError: true });
