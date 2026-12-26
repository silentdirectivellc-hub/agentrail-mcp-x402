#!/usr/bin/env node
/**
 * AgentRail Streamable-HTTP MCP Client Example (Node.js 20+, zero dependencies)
 * Usage:
 *   node examples/node_mcp_client.mjs
 *   AGENTRAIL_API_KEY=your_key node examples/node_mcp_client.mjs
 */

const MCP_URL = process.env.AGENTRAIL_MCP_URL || "https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp";
const API_KEY = process.env.AGENTRAIL_API_KEY || "";

async function rpc(method, params = {}, id = 1) {
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (API_KEY) headers["X-API-Key"] = API_KEY;
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const data = await res.json();
  return { status: res.status, headers: Object.fromEntries(res.headers.entries()), data };
}

const init = await rpc("initialize", {}, 1);
console.log("initialize:", init.status, init.data.result?.serverInfo);

const listed = await rpc("tools/list", {}, 2);
console.log(
  "tools:",
  (listed.data.result?.tools || []).map((t) => `${t.name} (${t._meta?.["x402/priceUsd"]})`),
);

const call = await rpc("tools/call", { name: "dns_check", arguments: { domain: "cloudflare.com", type: "MX" } }, 3);
console.log("dns_check status:", call.status, "remaining:", call.headers["x-ratelimit-remaining"]);
console.log(JSON.stringify(call.data.result?.structuredContent || call.data, null, 2));
