# AgentRail — Remote MCP + x402 Base USDC Micro-API Suite

Stateless Cloudflare Workers gateway exposing **Streamable-HTTP MCP** (`POST /mcp`, JSON-RPC 2.0) and **REST v1** endpoints for live DNS-over-HTTPS, email DMARC/SPF/DKIM deliverability, AI-search AEO/llms.txt auditing, SEC EDGAR Form D private placement search, and Grants.gov opportunity search.

- **Live Edge Gateway:** `https://bm6-agentrail-api.silentdirectivellc.workers.dev`
- **Developer Storefront & Live Tester:** `https://bm6-agentrail.pages.dev/`
- **OpenAPI 3.1 Spec:** `https://bm6-agentrail-api.silentdirectivellc.workers.dev/openapi.json`
- **MCP Discovery Manifest:** `https://bm6-agentrail-api.silentdirectivellc.workers.dev/.well-known/mcp.json`
- **LLM Context (`llms.txt`):** `https://bm6-agentrail-api.silentdirectivellc.workers.dev/llms.txt`

---

## Tools & Per-Call x402 Pricing

Start with **10 free keyless metered calls per UTC day per IP**. After the free quota, requests return `HTTP 402 Payment Required` with both x402 v2 (`PAYMENT-REQUIRED`) and x402 v1 (`accepts[]`) Base Mainnet USDC settlement requirements, or accept a subscriber `X-API-Key` ($29/$99/mo via MCPize, RapidAPI, or Zyla API Hub).

| MCP Tool | REST v1 Route | x402 Base USDC | Atomic Units (6 dec) | Data Sources |
| :--- | :--- | :---: | :---: | :--- |
| `dns_check` | `GET /v1/dns-check` | `$0.02` | `20000` | Cloudflare DNS-over-HTTPS (`A`, `AAAA`, `MX`, `TXT`, `NS`, `CAA`, DNSSEC AD) |
| `dmarc_audit` | `GET /v1/dmarc` | `$0.05` | `50000` | Live `/dmarc/api/audit` proxy + edge DoH SPF, DMARC, DKIM, MTA-STS, BIMI audit |
| `grants_gov_search` | `GET /v1/grants` | `$0.06` | `60000` | Public Grants.gov `api.grants.gov/v1/api/search2` |
| `aeo_audit` | `GET /v1/aeo` | `$0.08` | `80000` | Live `/aeopulse/api/audit` proxy + edge `robots.txt`, `llms.txt`, `sitemap.xml`, JSON-LD crawl |
| `sec_form_d_search` | `GET /v1/sec-form-d` | `$0.10` | `100000` | Public SEC EDGAR EFTS Form D / D/A private placement filings |

---

## Quickstart: Claude Desktop / Cursor / Claude Code

Add AgentRail as a remote Streamable-HTTP MCP server:

```json
{
  "mcpServers": {
    "agentrail": {
      "url": "https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp"
    }
  }
}
```

For higher monthly limits with a fiat subscriber key (MCPize, RapidAPI, or Zyla):

```json
{
  "mcpServers": {
    "agentrail": {
      "url": "https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp",
      "headers": {
        "X-API-Key": "YOUR_SUBSCRIBER_KEY"
      }
    }
  }
}
```

---

## Quickstart: cURL & x402 Inspection

```bash
# List all 5 MCP tools with x402 pricing metadata
curl -sS -X POST https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# Execute a live DMARC deliverability audit via REST v1
curl -sS "https://bm6-agentrail-api.silentdirectivellc.workers.dev/v1/dmarc?domain=stripe.com"

# Inspect live HTTP 402 x402 Base USDC challenge headers without exhausting free quota
curl -i "https://bm6-agentrail-api.silentdirectivellc.workers.dev/v1/sec-form-d?q=software&x402_quote=1"
```

### x402 Settlement Parameters

- **Network:** `eip155:8453` (Base Mainnet)
- **USDC Contract:** `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- **Recipient (`payTo`):** `0xb5d71eB58FaD6f6d6Ff0Cbc47689732DEbd549AE`
- **Client Headers:** `PAYMENT-SIGNATURE` (x402 v2) or `X-PAYMENT` (x402 v1)

---

## Self-Hosting & Running Tests

```bash
cd worker
node test_worker.mjs --self-test
npx wrangler deploy
```

See [`examples/`](./examples/) for zero-dependency Node.js, Python, cURL, and x402 client scripts, and [`server.json`](./server.json) for the Official MCP Registry manifest.

---

## Non-Government Disclosure (16 CFR 461.2)

AgentRail is an independent commercial software gateway operated by Silent Directive LLC. It is not affiliated with, endorsed by, or an official service of the U.S. Securities and Exchange Commission (SEC), Grants.gov, or any federal or state government agency. Public SEC EDGAR and Grants.gov records are retrieved from public APIs and remain freely accessible directly at `sec.gov` and `grants.gov`.

## License

MIT
