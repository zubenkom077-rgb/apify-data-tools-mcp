// Tool definitions: 1 MCP tool = 1 Apify Actor.
// Actor IDs come from ~/workspace/apify-actors/registry.csv (2026-12-18).
// Override any ID via env (e.g. after republishing under username/actor-name):
//   APIFY_ACTOR_EU_TENDERS, APIFY_ACTOR_GPU_PRICING, APIFY_ACTOR_AI_PRICING,
//   APIFY_ACTOR_CZECH_REGISTRY, APIFY_ACTOR_SEC_EDGAR
export const TOOLS = [
  {
    name: "search_eu_tenders",
    actorEnv: "APIFY_ACTOR_EU_TENDERS",
    actorId: "nYJr50ok3DeXqzUts",
    actorName: "eu-tenders-monitor",
    title: "Search EU public tenders (TED)",
    description:
      "Search fresh EU public procurement tenders from the official TED API. Filter by buyer country (ISO alpha-3, default SVK/CZE/AUT/POL), title keywords and CPV codes. Returns buyer, deadline, estimated value and direct TED notice URL per tender. Use for bid monitoring / morning tender alerts.",
    inputSchema: {
      type: "object",
      properties: {
        countries: { type: "array", items: { type: "string" }, default: ["SVK","CZE","AUT","POL"], description: "Buyer countries, ISO alpha-3 codes" },
        keywords: { type: "array", items: { type: "string" }, default: [], description: "Keywords matched against notice title" },
        cpvCodes: { type: "array", items: { type: "string" }, default: [], description: "CPV codes, e.g. 72000000 = IT services" },
        daysBack: { type: "integer", minimum: 1, maximum: 365, default: 7 },
        limit: { type: "integer", minimum: 1, maximum: 250, default: 100 }
      },
      additionalProperties: false
    }
  },
  {
    name: "get_gpu_cloud_pricing",
    actorEnv: "APIFY_ACTOR_GPU_PRICING",
    actorId: "ZvUO4nnMvv7pMnQXu",
    actorName: "gpu-cloud-pricing",
    title: "Get live GPU cloud pricing (Vast.ai)",
    description:
      "Live rentable GPU offers from the Vast.ai marketplace, cheapest first by USD/hour. Filter by GPU model (e.g. RTX 4090, A100, H100) and max price. Returns VRAM, reliability, location, CPU/RAM/disk and a direct rent link per offer.",
    inputSchema: {
      type: "object",
      properties: {
        gpuName: { type: "string", default: "RTX 4090", description: "Substring filter on GPU model; empty string = all GPUs" },
        maxPricePerHour: { type: "number", minimum: 0, default: 0, description: "USD/hour cap; 0 = no cap" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 }
      },
      additionalProperties: false
    }
  },
  {
    name: "check_ai_pricing",
    actorEnv: "APIFY_ACTOR_AI_PRICING",
    actorId: "QCSTl9AACQHfseXmA",
    actorName: "ai-pricing-watch",
    title: "Check AI provider pricing pages",
    description:
      "Check pricing pages of OpenAI, Anthropic, Google AI, Mistral, Together AI and Groq (or custom URLs). Returns extracted prices plus a SHA-256 content hash per page; pass previousHashes to get a changed=true/false flag for change detection.",
    inputSchema: {
      type: "object",
      properties: {
        urls: { type: "array", items: { type: "string" }, default: [], description: "Custom pricing URLs; empty = six-provider AI preset" },
        previousHashes: { type: "object", additionalProperties: { type: "string" }, default: {}, description: "Map URL -> hash from a previous run" }
      },
      additionalProperties: false
    }
  },
  {
    name: "search_czech_companies",
    actorEnv: "APIFY_ACTOR_CZECH_REGISTRY",
    actorId: "HOrawdyLtqzABuxNl",
    actorName: "czech-company-registry",
    title: "Search Czech company registry (ARES)",
    description:
      "Search the official Czech ARES business registry by company name or ICO registration number. Returns official name, DIC tax ID, legal form, registered address, founding date and NACE codes. Use for supplier / counterparty verification.",
    inputSchema: {
      type: "object",
      properties: {
        queries: { type: "array", items: { type: "string" }, minItems: 1, description: "Company names, or ICO numbers for exact lookup" },
        maxResultsPerQuery: { type: "integer", minimum: 1, maximum: 100, default: 10 }
      },
      required: ["queries"],
      additionalProperties: false
    }
  },
  {
    name: "search_sec_edgar_filings",
    actorEnv: "APIFY_ACTOR_SEC_EDGAR",
    actorId: "mL8FJ1R6EonXnspeF",
    actorName: "sec-edgar-filings",
    title: "Search SEC EDGAR filings",
    description:
      "Full-text search across SEC EDGAR company filings (official efts.sec.gov API). Filter by form type (10-K, 10-Q, 8-K, S-1) and date range. Returns company, CIK, form, filed date, accession number and direct filing URL.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", default: "artificial intelligence" },
        forms: { type: "array", items: { type: "string" }, default: [], description: "SEC form types; empty = all" },
        startDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "YYYY-MM-DD" },
        endDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "YYYY-MM-DD" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 }
      },
      additionalProperties: false
    }
  }
];

export function publicToolList() {
  return TOOLS.map(({ name, title, description, inputSchema }) => ({ name, title, description, inputSchema }));
}
export function findTool(name) { return TOOLS.find((t) => t.name === name); }
