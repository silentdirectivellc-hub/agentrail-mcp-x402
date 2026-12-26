# AgentRail (`BM #6`) — MCPize, RapidAPI, Zyla & Official MCP Registry Import Kit

> Canonical Worker Origin: `https://bm6-agentrail-api.silentdirectivellc.workers.dev`
> Developer Storefront: `https://bm6-agentrail.pages.dev/`
> Open-Core GitHub Repo: `https://github.com/silentdirectivellc-hub/agentrail-mcp-x402`
> Operator: Silent Directive LLC (`ops@silentdirectivellc.com`)

---

## 1. Live Discovery & Import URLs (1-Click Import Ready)

| Artifact | Live URL | Used By |
| :--- | :--- | :--- |
| **Streamable-HTTP MCP Endpoint** | `https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp` | MCPize, Official MCP Registry, Claude Desktop, Cursor |
| **OpenAPI 3.1 Specification** | `https://bm6-agentrail-api.silentdirectivellc.workers.dev/openapi.json` | RapidAPI, Zyla API Hub, Postman, ChatGPT Actions |
| **MCP Well-Known Discovery** | `https://bm6-agentrail-api.silentdirectivellc.workers.dev/.well-known/mcp.json` | Autonomous agent crawlers & MCP directories |
| **LLM Context File** | `https://bm6-agentrail-api.silentdirectivellc.workers.dev/llms.txt` | AI coding agents & answer engines |
| **Health & Telemetry** | `https://bm6-agentrail-api.silentdirectivellc.workers.dev/v1/health` | Uptime checks & marketplace monitors |
| **Official Registry Manifest** | `https://raw.githubusercontent.com/silentdirectivellc-hub/agentrail-mcp-x402/main/server.json` | Official MCP Registry (`registry.modelcontextprotocol.io`) |

---

## 2. Pricing Matrix (Dual-Rail: x402 Base USDC + Fiat Marketplace Plans)

### A. Keyless Free & x402 Pay-Per-Call (Base Mainnet `eip155:8453`)

- **Free Tier:** `10` metered calls / UTC day / client IP (no signup, no API key).
- **USDC Contract:** `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (`USD Coin`, 6 decimals, EIP-3009 v2).
- **Recipient (`payTo`):** `0xb5d71eB58FaD6f6d6Ff0Cbc47689732DEbd549AE`.
- **Challenge Headers:** `HTTP 402 Payment Required` + `PAYMENT-REQUIRED` (Base64 x402 v2) + JSON `accepts[]` (x402 v1).
- **Client Proof Headers:** `PAYMENT-SIGNATURE` (v2) or `X-PAYMENT` (v1).
- **On-Demand 402 Probe:** Append `?x402_quote=1` or pass `X-Force-402: 1` on any metered route to inspect live HTTP 402 headers on call #1.

| Tool Name | REST Path | Price (USDC) | Atomic Units (6 dec) | Upstream Data Source |
| :--- | :--- | :---: | :---: | :--- |
| `dns_check` | `GET/POST /v1/dns-check` | `$0.02` | `20000` | Cloudflare DoH (`A/AAAA/MX/TXT/NS/CAA` + DNSSEC AD) |
| `dmarc_audit` | `GET/POST /v1/dmarc` | `$0.05` | `50000` | Live `/dmarc/api/audit` proxy + edge DoH SPF/DMARC/DKIM/MTA-STS/BIMI fallback |
| `grants_gov_search` | `GET/POST /v1/grants` | `$0.06` | `60000` | Public Grants.gov `api.grants.gov/v1/api/search2` |
| `aeo_audit` | `GET/POST /v1/aeo` | `$0.08` | `80000` | Live `/aeopulse/api/audit` proxy + edge `robots.txt`/`llms.txt`/`sitemap.xml`/JSON-LD crawl |
| `sec_form_d_search` | `GET/POST /v1/sec-form-d` | `$0.10` | `100000` | Public SEC EDGAR EFTS `efts.sec.gov/LATEST/search-index` Form D / D/A |

### B. Fiat Subscription Plans (MCPize / RapidAPI / Zyla API Hub)

| Tier | Monthly Price | Included Quota | Overage / Upgrade | Auth Header |
| :--- | :---: | :---: | :---: | :--- |
| **Basic / Sandbox** | `$0/mo` | `300 calls/mo` (or 10/day keyless) | Upgrade or x402 USDC | Marketplace gateway header |
| **Starter** | `$29/mo` | `5,000 calls/mo` | `$0.008/extra call` | `X-API-Key` / Proxy Secret |
| **Growth** | `$99/mo` | `30,000 calls/mo` | `$0.004/extra call` | `X-API-Key` / Proxy Secret |

---

## 3. Platform-by-Platform Import Instructions

### A. MCPize (`mcpize.com`)
1. Create new Remote MCP Server -> select **Streamable HTTP**.
2. **Server URL:** `https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp`
3. **Health / Discovery Check:** `POST /mcp` with `{"jsonrpc":"2.0","id":1,"method":"tools/list"}` returns all 5 tools with JSON Schema and `readOnlyHint: true`.
4. **Auth Injection:** Configure MCPize to inject `X-API-Key: <MCPIZE_SHARED_KEY>` on paid subscriber calls, then bind that key into the Worker secret via:
   `wrangler secret put SUBSCRIBER_API_KEYS` (JSON map: `{"<key>":{"tier":"starter_29","channel":"mcpize"}}`).
5. **Listing Title:** `AgentRail — Live DNS, DMARC, AEO, SEC Form D & Grants.gov MCP`
6. **Tags:** `mcp`, `dns`, `dmarc`, `aeo`, `sec-edgar`, `grants-gov`, `x402`, `compliance`

### B. RapidAPI (`rapidapi.com/provider`)
1. In RapidAPI Provider Studio, choose **Import OpenAPI Specification (URL)**.
2. **OpenAPI URL:** `https://bm6-agentrail-api.silentdirectivellc.workers.dev/openapi.json`
3. **Base URL:** `https://bm6-agentrail-api.silentdirectivellc.workers.dev`
4. **Firewall / Proxy Secret:** Copy the generated `X-RapidAPI-Proxy-Secret` from RapidAPI Studio Security settings and bind it to the Cloudflare Worker secret `RAPIDAPI_PROXY_SECRET` (`wrangler secret put RAPIDAPI_PROXY_SECRET`). The Worker validates it in constant time and bypasses the free IP quota automatically.
5. **Recommended Categories:** `Data`, `Tools`, `Finance` (separate listing or unified bundle with `$0` Basic / `$29` Pro / `$99` Ultra tiers).

### C. Zyla API Hub (`zylalabs.com`)
1. Submit new REST API using OpenAPI URL `https://bm6-agentrail-api.silentdirectivellc.workers.dev/openapi.json`.
2. Configure custom upstream header `X-Zyla-API-Key: <ZYLA_SECRET>` and bind it to Cloudflare Worker secret `ZYLA_PROXY_SECRET`.
3. Map the 5 endpoints (`GET /v1/dns-check`, `GET /v1/dmarc`, `GET /v1/aeo`, `GET /v1/sec-form-d`, `GET /v1/grants`) and set pricing to `$29/mo` (5,000 calls) and `$99/mo` (30,000 calls).

### D. Official MCP Registry (`modelcontextprotocol.io`)
1. Manifest is ready at `data/bm6_agentrail/server.json` and mirrored in `https://github.com/silentdirectivellc-hub/agentrail-mcp-x402/blob/main/server.json`.
2. Publish via `mcp-publisher publish` once authenticated with GitHub OAuth for namespace `io.github.silentdirectivellc-hub/agentrail-mcp-x402`.

---

## 4. Compliance & Disclosure Checklist (Mandatory on All Listings)

- **FTC 16 CFR 461.2 (Non-Government Affiliation):** Include verbatim in every marketplace description: *"AgentRail is an independent commercial software gateway operated by Silent Directive LLC. It is not affiliated with, endorsed by, or an official service of the U.S. SEC, Grants.gov, or any government agency. Official public filings remain freely available at sec.gov and grants.gov."*
- **FTC 16 CFR Part 255:** Disclose platform affiliate/revenue-share arrangements where marketplace links are published.
- **Zero-Secret Hygiene:** Never commit `SUBSCRIBER_API_KEYS`, `RAPIDAPI_PROXY_SECRET`, or `ZYLA_PROXY_SECRET` to git; store strictly as Cloudflare Worker encrypted secrets.
