---
name: apify-data-tools
description: Get live structured data via Apify Actors — EU public tenders (TED), GPU cloud pricing, AI model pricing, Czech company registry (ARES), SEC EDGAR filings. Use when the user asks for current tenders, cheapest GPU rental, AI API prices, verifying a Czech company by ICO, or recent SEC filings.
---

# Apify Data Tools

Five live-data tools, each backed by a public Apify Actor that runs on the
user's own Apify account (pay-per-result-row, typically cents per call).

## Tools

- `search_eu_tenders` — EU public tenders from TED: buyer, deadline, value,
  notice URL. Filter by country / keyword / CPV.
- `get_gpu_cloud_pricing` — live Vast.ai GPU offers, cheapest $/hour first.
- `check_ai_pricing` — OpenAI/Anthropic/Google/Mistral/Together/Groq pricing.
- `search_czech_companies` — official ARES records by name or ICO.
- `search_sec_edgar_filings` — SEC EDGAR filing search by form + date range.

## Setup

The MCP server is open source (MIT, zero dependencies, Node >= 18):
https://github.com/zubenkom077-rgb/apify-data-tools-mcp

1. Get an Apify token: https://console.apify.com/settings/integrations
2. Clone the repo and add to your MCP client:

```json
{
  "mcpServers": {
    "apify-data-tools": {
      "command": "node",
      "args": ["/path/to/apify-data-tools-mcp/src/index.js"],
      "env": { "APIFY_TOKEN": "apify_api_..." }
    }
  }
}
```

## Rules

- Warn the user before large calls: each call bills their Apify account
  per result row (EU tenders $0.002/row, GPU $0.0015/row, others $0.01/row,
  plus platform usage). Default to a small `limit` (e.g. 20).
- Never ask the user to paste their Apify token into chat; it belongs in
  the MCP client env config only.
- Link the source notice/record URL from results when citing a tender,
  company, or filing.
