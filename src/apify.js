// Minimal Apify API client. Token ONLY from env APIFY_TOKEN — never hardcode,
// never log it, never put it in a URL (Authorization header instead).
export async function runActor(tool, input, opts = {}) {
  const token = opts.token ?? process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error(
      "APIFY_TOKEN is not set. Get a token at https://console.apify.com/settings/integrations " +
      "and pass it via the MCP client env config (see README). The server never stores it."
    );
  }
  const actorId = process.env[tool.actorEnv] || tool.actorId;
  const base = (opts.apiBase ?? process.env.APIFY_API_BASE ?? "https://api.apify.com").replace(/\/$/, "");
  const timeoutSecs = Number(opts.timeoutSecs ?? process.env.APIFY_TIMEOUT_SECS ?? 180);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  // run-sync-get-dataset-items: starts the Actor, waits, returns dataset rows as JSON.
  const url = `${base}/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?timeout=${timeoutSecs}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), (timeoutSecs + 30) * 1000);
  let res;
  try {
    res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(input ?? {}),
      signal: ctrl.signal
    });
  } catch (e) {
    throw new Error(`Apify request failed for ${tool.actorName}: ${e.name === "AbortError" ? "timed out" : e.message}`);
  } finally { clearTimeout(timer); }
  const text = await res.text();
  if (!res.ok) {
    // Truncate upstream body; it must never echo the token (we never send it in body/URL).
    throw new Error(`Apify API ${res.status} for ${tool.actorName}: ${text.slice(0, 500)}`);
  }
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`Apify returned non-JSON for ${tool.actorName}`); }
  return Array.isArray(data) ? data : [data];
}
