#!/usr/bin/env bash
set -euo pipefail

BASE="${AGENTRAIL_BASE_URL:-https://bm6-agentrail-api.silentdirectivellc.workers.dev}"

echo "=== 1. Health & x402 Config ==="
curl -sS "${BASE}/v1/health" | jq '{status, service, freeDailyLimitPerIp, x402}'

echo "=== 2. MCP tools/list ==="
curl -sS -X POST "${BASE}/mcp" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | jq '.result.tools | map({name, price: ._meta["x402/priceUsd"]})'

echo "=== 3. Live DNS-over-HTTPS Check ==="
curl -sS "${BASE}/v1/dns-check?domain=cloudflare.com&type=MX" | jq '{domain, dnssecValidated, records}'

echo "=== 4. Live HTTP 402 x402 Base USDC Quote Probe ==="
curl -i -sS "${BASE}/v1/dmarc?domain=stripe.com&x402_quote=1" | head -n 20
