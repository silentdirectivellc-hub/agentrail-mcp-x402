#!/usr/bin/env node
/**
 * AgentRail x402 Base USDC Discovery & EIP-3009 Header Inspector (Node.js 20+)
 * Demonstrates reading HTTP 402 Payment Required challenges on Base Mainnet (eip155:8453).
 */

const BASE = process.env.AGENTRAIL_BASE_URL || "https://bm6-agentrail-api.silentdirectivellc.workers.dev";
const TARGET = `${BASE}/v1/sec-form-d?q=software&limit=3&x402_quote=1`;

const res = await fetch(TARGET, { headers: { Accept: "application/json" } });
console.log("HTTP status:", res.status);

if (res.status !== 402) {
  console.log("Unexpected non-402 response:", await res.text());
  process.exit(1);
}

const b64Header = res.headers.get("payment-required");
const v2Requirement = JSON.parse(Buffer.from(b64Header, "base64").toString("utf8"));
const v1Body = await res.json();

console.log("\nDecoded x402 v2 PAYMENT-REQUIRED header:");
console.log(JSON.stringify(v2Requirement, null, 2));

console.log("\nDecoded x402 v1 accepts[0]:");
console.log(JSON.stringify(v1Body.accepts[0], null, 2));

console.log("\nNext step with @x402/fetch or viem/ethers EIP-3009 signer:");
console.log("1. Sign TransferWithAuthorization for Base USDC (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913)");
console.log("2. Base64-encode the signed payload into the PAYMENT-SIGNATURE request header");
console.log("3. Retry the original HTTP or MCP request; verify settlement in PAYMENT-RESPONSE");
