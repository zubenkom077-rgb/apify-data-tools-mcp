# Apify Data Tools — MCP Server

Five live-data tools for AI agents, backed by [Apify](https://apify.com) Actors.
Ask your agent *"find Slovak IT tenders from this week"*, *"cheapest H100 right now"*,
or *"verify this Czech supplier by ICO"* — it calls the tool, the Actor runs on
**your own Apify account**, and structured rows come back. No scraping code, no
stale price lists, official data sources (TED, ARES, SEC EDGAR, Vast.ai).

| Tool | Actor | What it returns |
|---|---|---|
| `search_eu_tenders` | eu-tenders-monitor | EU public tenders (TED): buyer, deadline, value, notice URL. Filter country / keyword / CPV |
| `get_gpu_cloud_pricing` | gpu-cloud-pricing | Live Vast.ai GPU offers, cheapest $/hour first, with rent link |
| `check_ai_pricing` | ai-pricing-watch | OpenAI/Anthropic/Google/Mistral/Together/Groq pricing pages: prices + change hash |
| `search_czech_companies` | czech-company-registry | Official ARES records by name or ICO: DIC, address, NACE |
| `search_sec_edgar_filings` | sec-edgar-filings | SEC EDGAR full-text filing search by form + date range |

## Cost — read this

Each tool call runs an Apify Actor on the account that owns `APIFY_TOKEN` and is
billed pay-per-result-row by Apify (indicative: EU tenders $0.002/row, GPU $0.0015/row, the other
four $0.01/row, plus Apify platform usage — check the Actor page on Apify Store
for the current price before heavy use). A typical call with `limit: 20` costs
cents. **Never expose the HTTP mode publicly with your token** — anyone calling
it would spend your balance. HTTP mode is for your own machine/network and
supports a shared secret (`MCP_AUTH_TOKEN`).

## Setup

Requires Node.js >= 18. Zero npm dependencies.

1. Get an Apify token: https://console.apify.com/settings/integrations
2. Add to your MCP client (Claude Desktop / Cursor / VS Code example):

```json
{
  "mcpServers": {
    "apify-data-tools": {
      "command": "npx",
      "args": ["-y", "apify-data-tools-mcp"],
      "env": { "APIFY_TOKEN": "apify_api_..." }
    }
  }
}
```

From a local clone instead: `"command": "node", "args": ["/path/to/mcp-actors/src/index.js"]`.

The token is read only from the environment, sent only as an `Authorization`
header to `api.apify.com`, and never logged or stored.

## HTTP mode (self-hosting)

```bash
APIFY_TOKEN=apify_api_... MCP_AUTH_TOKEN=change-me PORT=8080 npm run start:http
# POST http://127.0.0.1:8080/mcp   (JSON-RPC 2.0, Streamable-HTTP style)
# GET  http://127.0.0.1:8080/health
```

## Configuration

| Env | Default | Meaning |
|---|---|---|
| `APIFY_TOKEN` | — (required for tool calls) | Your Apify API token |
| `APIFY_TIMEOUT_SECS` | `180` | Actor run timeout |
| `APIFY_ACTOR_EU_TENDERS` etc. | built-in Actor IDs | Override Actor ID/name per tool |
| `PORT` / `HOST` / `MCP_AUTH_TOKEN` | `8080` / `127.0.0.1` / unset | HTTP mode only |

## Development

```bash
npm test   # mock-based: no network, no real token needed
```

## Glama listing

[![zubenkom077-rgb/apify-data-tools-mcp MCP server](https://glama.ai/mcp/servers/zubenkom077-rgb/apify-data-tools-mcp/badges/score.svg)](https://glama.ai/mcp/servers/zubenkom077-rgb/apify-data-tools-mcp)

This server is listed on [Glama](https://glama.ai/mcp/servers/zubenkom077-rgb/apify-data-tools-mcp), where you can browse its tools, check its score, and test it online using the MCP Inspector.

## License

MIT
