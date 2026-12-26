#!/usr/bin/env node
/**
 * Automated unit + HTTP socket self-test suite for BM #6 AgentRail Worker.
 * Run on OVH: node tools/bm6_agentrail/worker/test_worker.mjs --self-test
 */

import assert from "node:assert/strict";
import http from "node:http";
import {
  DEFAULT_CONFIG,
  TOOL_CATALOG,
  handleRequest,
  normalizePublicDomain,
  resetIsolateUsageForTests,
} from "./src/index.mjs";

const TEST_ENV = {
  ...DEFAULT_CONFIG,
  FREE_DAILY_LIMIT: "10",
  SUBSCRIBER_API_KEYS: JSON.stringify({
    ar_test_starter_key_2026: { tier: "starter_29", channel: "mcpize" },
    ar_test_growth_key_2026: { tier: "growth_99", channel: "direct" },
  }),
  RAPIDAPI_PROXY_SECRET: "rapid_test_secret_2026",
  ZYLA_PROXY_SECRET: "zyla_test_secret_2026",
};

function makeMockFetch() {
  return async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith("https://cloudflare-dns.com/dns-query")) {
      const parsed = new URL(u);
      const name = parsed.searchParams.get("name") || "";
      const type = parsed.searchParams.get("type") || "A";
      if (name.startsWith("_dmarc.")) {
        return new Response(
          JSON.stringify({
            Status: 0,
            AD: true,
            Answer: [{ name, type: 16, TTL: 300, data: '"v=DMARC1; p=reject; rua=mailto:dmarc@example.com; pct=100"' }],
          }),
          { status: 200, headers: { "Content-Type": "application/dns-json" } },
        );
      }
      if (name.includes("._domainkey.") && name.startsWith("google.")) {
        return new Response(
          JSON.stringify({
            Status: 0,
            AD: true,
            Answer: [{ name, type: 16, TTL: 300, data: '"v=DKIM1; k=rsa; p=MIIBIjANBgkq"' }],
          }),
          { status: 200, headers: { "Content-Type": "application/dns-json" } },
        );
      }
      if (name.startsWith("_mta-sts.")) {
        return new Response(
          JSON.stringify({ Status: 0, AD: true, Answer: [{ name, type: 16, TTL: 300, data: '"v=STSv1; id=20261226"' }] }),
          { status: 200, headers: { "Content-Type": "application/dns-json" } },
        );
      }
      if (type === "TXT") {
        return new Response(
          JSON.stringify({
            Status: 0,
            AD: true,
            Answer: [{ name, type: 16, TTL: 300, data: '"v=spf1 include:_spf.google.com -all"' }],
          }),
          { status: 200, headers: { "Content-Type": "application/dns-json" } },
        );
      }
      if (type === "MX") {
        return new Response(
          JSON.stringify({
            Status: 0,
            AD: true,
            Answer: [{ name, type: 15, TTL: 300, data: "10 aspmx.l.google.com." }],
          }),
          { status: 200, headers: { "Content-Type": "application/dns-json" } },
        );
      }
      return new Response(
        JSON.stringify({ Status: 0, AD: true, Answer: [{ name, type: 1, TTL: 300, data: "104.16.132.229" }] }),
        { status: 200, headers: { "Content-Type": "application/dns-json" } },
      );
    }

    if (u.includes("/dmarc/api/audit")) {
      // Simulate upstream rate limit to verify resilient edge fallback
      return new Response(JSON.stringify({ ok: false, error: "rate_limit_exceeded" }), { status: 429 });
    }

    if (u.includes("/aeopulse/api/audit")) {
      return new Response(JSON.stringify({ ok: false, error: "rate_limit_exceeded" }), { status: 429 });
    }

    if (u === "https://example.com/") {
      return new Response(
        `<!doctype html><html><head><title>Example Cloud</title><meta name="description" content="Edge network"><link rel="canonical" href="https://example.com/"><meta property="og:title" content="Example Cloud"><script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Example"}</script></head><body><h1>Example Cloud</h1></body></html>`,
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } },
      );
    }
    if (u === "https://example.com/robots.txt") {
      return new Response("User-agent: *\nAllow: /\nUser-agent: CCBot\nDisallow: /\n", {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      });
    }
    if (u === "https://example.com/llms.txt") {
      return new Response("# Example Cloud\n> Live infrastructure documentation and pricing for LLM agents.\n", {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      });
    }
    if (u === "https://example.com/sitemap.xml") {
      return new Response("<urlset><url><loc>https://example.com/</loc></url></urlset>", {
        status: 200,
        headers: { "Content-Type": "application/xml" },
      });
    }

    if (u.startsWith("https://efts.sec.gov/LATEST/search-index")) {
      return new Response(
        JSON.stringify({
          hits: {
            total: { value: 2 },
            hits: [
              {
                _source: {
                  ciks: ["0002100001"],
                  display_names: ["Older Co Inc. (CIK 0002100001)"],
                  form: "D",
                  file_date: "2026-10-01",
                  biz_locations: ["Austin, TX"],
                  biz_states: ["TX"],
                  adsh: "0002100001-26-000001",
                },
              },
              {
                _source: {
                  ciks: ["0002100002"],
                  display_names: ["Newer Software LLC (CIK 0002100002)"],
                  form: "D/A",
                  file_date: "2026-12-20",
                  biz_locations: ["San Francisco, CA"],
                  biz_states: ["CA"],
                  adsh: "0002100002-26-000002",
                },
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    if (u === "https://api.grants.gov/v1/api/search2") {
      return new Response(
        JSON.stringify({
          errorcode: 0,
          data: {
            hitCount: 1,
            oppHits: [
              {
                id: "361238",
                number: "26-503",
                title: "CyberAI Scholarship for Service",
                agencyCode: "NSF",
                agency: "U.S. National Science Foundation",
                openDate: "02/04/2026",
                closeDate: "04/05/2027",
                oppStatus: "posted",
                cfdaList: ["47.076"],
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    if (u.endsWith("/verify")) {
      const body = JSON.parse(init.body);
      const payer = body?.paymentPayload?.payload?.authorization?.from;
      return new Response(JSON.stringify({ isValid: Boolean(payer), payer }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (u.endsWith("/settle")) {
      return new Response(
        JSON.stringify({
          success: true,
          network: "eip155:8453",
          transaction: "0x" + "ab".repeat(32),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response("not found", { status: 404 });
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test("SSRF and domain normalization guard", () => {
  assert.equal(normalizePublicDomain("https://Cloudflare.com/docs").domain, "cloudflare.com");
  assert.equal(normalizePublicDomain("localhost").ok, false);
  assert.equal(normalizePublicDomain("127.0.0.1").ok, false);
  assert.equal(normalizePublicDomain("169.254.169.254").ok, false);
  assert.equal(normalizePublicDomain("metadata.google.internal").ok, false);
  assert.equal(normalizePublicDomain("http://user:pass@example.com").ok, false);
});

test("Free discovery endpoints: /v1/health, /openapi.json, /.well-known/mcp.json, /llms.txt", async () => {
  const mf = makeMockFetch();
  const healthRes = await handleRequest(new Request("https://bm6-agentrail-api.silentdirectivellc.workers.dev/v1/health"), TEST_ENV, null, mf);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, "ok");
  assert.equal(health.x402.asset, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
  assert.equal(health.freeDailyLimitPerIp, 10);

  const openapiRes = await handleRequest(new Request("https://bm6-agentrail-api.silentdirectivellc.workers.dev/openapi.json"), TEST_ENV, null, mf);
  assert.equal(openapiRes.status, 200);
  const spec = await openapiRes.json();
  assert.equal(spec.openapi, "3.1.0");
  for (const p of ["/v1/health", "/v1/dns-check", "/v1/dmarc", "/v1/aeo", "/v1/sec-form-d", "/v1/grants", "/mcp"]) {
    assert.ok(spec.paths[p], `Missing OpenAPI path ${p}`);
  }

  const mcpWellKnown = await handleRequest(new Request("https://bm6-agentrail-api.silentdirectivellc.workers.dev/.well-known/mcp.json"), TEST_ENV, null, mf);
  assert.equal(mcpWellKnown.status, 200);
  const mk = await mcpWellKnown.json();
  assert.equal(mk.tools.length, 5);
  assert.match(mk.disclosure, /16 CFR 461\.2/);

  const llmsRes = await handleRequest(new Request("https://bm6-agentrail-api.silentdirectivellc.workers.dev/llms.txt"), TEST_ENV, null, mf);
  assert.equal(llmsRes.status, 200);
  const llms = await llmsRes.text();
  assert.match(llms, /0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913/);
  assert.match(llms, /16 CFR 461\.2/);
});

test("MCP JSON-RPC 2.0 initialize, tools/list, resources/list, tools/call", async () => {
  resetIsolateUsageForTests();
  const mf = makeMockFetch();
  const mcpCall = (body, headers = {}) =>
    handleRequest(
      new Request("https://bm6-agentrail-api.silentdirectivellc.workers.dev/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.10", ...headers },
        body: JSON.stringify(body),
      }),
      TEST_ENV,
      null,
      mf,
    );

  const initRes = await mcpCall({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(initRes.status, 200);
  const initJson = await initRes.json();
  assert.equal(initJson.result.serverInfo.name, "agentrail-mcp");

  const listRes = await mcpCall({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.result.tools.length, Object.keys(TOOL_CATALOG).length);

  const callRes = await mcpCall({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "dmarc_audit", arguments: { domain: "example.com" } },
  });
  assert.equal(callRes.status, 200);
  assert.equal(callRes.headers.get("X-RateLimit-Remaining"), "9");
  const callJson = await callRes.json();
  assert.equal(callJson.result.isError, false);
  assert.equal(callJson.result.structuredContent.grade, "A");
  assert.equal(callJson.result.structuredContent.source, "edge_live_doh");
});

test("All 5 REST v1 endpoints work with live-format parsing and disclosures", async () => {
  resetIsolateUsageForTests();
  const mf = makeMockFetch();
  const h = { "CF-Connecting-IP": "198.51.100.20" };

  const dns = await (await handleRequest(new Request("https://edge.test/v1/dns-check?domain=example.com&type=ALL", { headers: h }), TEST_ENV, null, mf)).json();
  assert.equal(dns.ok, true);
  assert.equal(dns.dnssecValidated, true);

  const dmarc = await (await handleRequest(new Request("https://edge.test/v1/dmarc?domain=example.com", { headers: h }), TEST_ENV, null, mf)).json();
  assert.equal(dmarc.ok, true);
  assert.equal(dmarc.dmarc.policy, "reject");

  const aeo = await (await handleRequest(new Request("https://edge.test/v1/aeo?domain=example.com", { headers: h }), TEST_ENV, null, mf)).json();
  assert.equal(aeo.ok, true);
  assert.equal(aeo.checks.llmsTxtPresent, true);
  assert.equal(aeo.aiCrawlers.CCBot, "blocked");
  assert.equal(aeo.aiCrawlers.GPTBot, "allowed");

  const sec = await (await handleRequest(new Request("https://edge.test/v1/sec-form-d?q=software&limit=5", { headers: h }), TEST_ENV, null, mf)).json();
  assert.equal(sec.ok, true);
  assert.equal(sec.filings[0].fileDate, "2026-12-20");
  assert.match(sec.disclosure, /16 CFR 461\.2/);

  const grants = await (await handleRequest(new Request("https://edge.test/v1/grants?q=cyber&limit=5", { headers: h }), TEST_ENV, null, mf)).json();
  assert.equal(grants.ok, true);
  assert.equal(grants.opportunities[0].agencyCode, "NSF");
  assert.match(grants.disclosure, /16 CFR 461\.2/);
});

test("10 free calls/day/IP metering -> 11th call returns HTTP 402 x402 Base USDC challenge", async () => {
  resetIsolateUsageForTests();
  const mf = makeMockFetch();
  const ip = "203.0.113.77";

  for (let i = 1; i <= 10; i += 1) {
    const res = await handleRequest(
      new Request("https://edge.test/v1/dns-check?domain=example.com&type=A", {
        headers: { "CF-Connecting-IP": ip },
      }),
      TEST_ENV,
      null,
      mf,
    );
    assert.equal(res.status, 200, `Call #${i} should be 200`);
    assert.equal(res.headers.get("X-RateLimit-Remaining"), String(10 - i));
  }

  const res11 = await handleRequest(
    new Request("https://edge.test/v1/sec-form-d?q=ai", {
      headers: { "CF-Connecting-IP": ip },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(res11.status, 402);
  const payReqHeader = res11.headers.get("PAYMENT-REQUIRED");
  assert.ok(payReqHeader, "Missing PAYMENT-REQUIRED x402 v2 header");
  const decodedV2 = JSON.parse(Buffer.from(payReqHeader, "base64").toString("utf8"));
  assert.equal(decodedV2.x402Version, 2);
  assert.equal(decodedV2.accepts[0].amount, "100000");
  assert.equal(decodedV2.accepts[0].asset, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
  assert.equal(decodedV2.accepts[0].network, "eip155:8453");

  const body11 = await res11.json();
  assert.equal(body11.x402Version, 1);
  assert.equal(body11.accepts[0].maxAmountRequired, "100000");
  assert.equal(body11.accepts[0].payTo, DEFAULT_CONFIG.X402_PAY_TO);
});

test("X-API-Key, RapidAPI, Zyla subscriber bypass and invalid key 401", async () => {
  const mf = makeMockFetch();
  // Same exhausted IP from previous test succeeds with valid X-API-Key
  const validRes = await handleRequest(
    new Request("https://edge.test/v1/dns-check?domain=example.com&type=A", {
      headers: { "CF-Connecting-IP": "203.0.113.77", "X-API-Key": "ar_test_starter_key_2026" },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(validRes.status, 200);
  assert.equal(validRes.headers.get("X-AgentRail-Tier"), "mcpize:starter_29");

  const rapidRes = await handleRequest(
    new Request("https://edge.test/v1/dns-check?domain=example.com&type=A", {
      headers: { "CF-Connecting-IP": "203.0.113.77", "X-RapidAPI-Proxy-Secret": "rapid_test_secret_2026" },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(rapidRes.status, 200);
  assert.match(rapidRes.headers.get("X-AgentRail-Tier"), /^rapidapi:/);

  const zylaRes = await handleRequest(
    new Request("https://edge.test/v1/dns-check?domain=example.com&type=A", {
      headers: { "CF-Connecting-IP": "203.0.113.77", "X-Zyla-API-Key": "zyla_test_secret_2026" },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(zylaRes.status, 200);
  assert.equal(zylaRes.headers.get("X-AgentRail-Tier"), "zyla:subscriber");

  const badRes = await handleRequest(
    new Request("https://edge.test/v1/dns-check?domain=example.com&type=A", {
      headers: { "X-API-Key": "wrong_key" },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(badRes.status, 401);
});

test("x402 Base USDC PAYMENT-SIGNATURE validation (reject underpaid, accept valid facilitator-verified)", async () => {
  const mf = makeMockFetch();
  const makePayHeader = (value, to = DEFAULT_CONFIG.X402_PAY_TO) =>
    Buffer.from(
      JSON.stringify({
        x402Version: 1,
        scheme: "exact",
        network: "eip155:8453",
        asset: DEFAULT_CONFIG.X402_USDC_CONTRACT,
        payload: {
          signature: "0x" + "11".repeat(65),
          authorization: {
            from: "0x" + "22".repeat(20),
            to,
            value: String(value),
            validAfter: "0",
            validBefore: String(Math.floor(Date.now() / 1000) + 600),
            nonce: "0x" + "33".repeat(32),
          },
        },
      }),
    ).toString("base64");

  // Underpaid for dmarc ($0.05 = 50000)
  const underpaid = await handleRequest(
    new Request("https://edge.test/v1/dmarc?domain=example.com", {
      headers: { "CF-Connecting-IP": "203.0.113.77", "PAYMENT-SIGNATURE": makePayHeader(10000) },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(underpaid.status, 402);
  const underJson = await underpaid.json();
  assert.equal(underJson.reason, "insufficient_amount");

  // Valid payment
  const paid = await handleRequest(
    new Request("https://edge.test/v1/dmarc?domain=example.com", {
      headers: { "CF-Connecting-IP": "203.0.113.77", "PAYMENT-SIGNATURE": makePayHeader(50000) },
    }),
    TEST_ENV,
    null,
    mf,
  );
  assert.equal(paid.status, 200);
  assert.equal(paid.headers.get("X-AgentRail-Tier"), "x402:base_usdc");
  assert.ok(paid.headers.get("PAYMENT-RESPONSE"), "Missing PAYMENT-RESPONSE settlement header");
});

test("Live local HTTP TCP socket round-trip test", async () => {
  resetIsolateUsageForTests();
  const mf = makeMockFetch();
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(`http://127.0.0.1${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
    });
    const wRes = await handleRequest(wReq, TEST_ENV, null, mf);
    res.writeHead(wRes.status, Object.fromEntries(wRes.headers.entries()));
    res.end(Buffer.from(await wRes.arrayBuffer()));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const r1 = await fetch(`http://127.0.0.1:${port}/v1/health`);
    assert.equal(r1.status, 200);
    const r2 = await fetch(`http://127.0.0.1:${port}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }),
    });
    assert.equal(r2.status, 200);
    const j2 = await r2.json();
    assert.equal(j2.result.tools.length, 5);

    const r3 = await fetch(`http://127.0.0.1:${port}/v1/aeo?domain=example.com&x402_quote=1`);
    assert.equal(r3.status, 402);
    assert.ok(r3.headers.get("payment-required"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

let passed = 0;
for (const t of tests) {
  try {
    await t.fn();
    passed += 1;
    console.log(`PASS [${passed}/${tests.length}] ${t.name}`);
  } catch (err) {
    console.error(`FAIL ${t.name}:`, err);
    process.exit(1);
  }
}
console.log(`ALL_TESTS_PASSED ${passed}/${tests.length}`);
