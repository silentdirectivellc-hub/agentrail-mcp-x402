/**
 * BM #6 — AgentRail Remote MCP + x402 Base USDC + Micro-API Suite
 * Cloudflare Worker (`bm6-agentrail-api`)
 *
 * Protocols:
 * - Stateless Streamable-HTTP MCP (JSON-RPC 2.0 on POST /mcp)
 * - REST v1 (/v1/health, /v1/dns-check, /v1/dmarc, /v1/aeo, /v1/sec-form-d, /v1/grants)
 * - Discovery (/openapi.json, /.well-known/mcp.json, /llms.txt)
 * - Payment & Metering:
 *   * 10 free keyless metered calls/UTC-day/IP
 *   * HTTP 402 Payment Required with x402 v2 PAYMENT-REQUIRED header + v1 accepts body
 *     (Base Mainnet eip155:8453 USDC 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913)
 *   * X-API-Key / X-RapidAPI-Proxy-Secret / X-Zyla-API-Key fiat subscriber tiers ($29/$99/mo)
 *
 * Disclosure (16 CFR 461.2): Independent commercial software gateway operated by
 * Silent Directive LLC. Not affiliated with or endorsed by the U.S. SEC, Grants.gov,
 * or any federal government agency.
 */

export const DEFAULT_CONFIG = Object.freeze({
  SERVICE_NAME: "bm6-agentrail-api",
  SERVICE_VERSION: "1.0.0",
  FREE_DAILY_LIMIT: 10,
  X402_NETWORK: "eip155:8453",
  X402_NETWORK_ALIAS: "base",
  X402_USDC_CONTRACT: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  X402_PAY_TO: "0xb5d71eB58FaD6f6d6Ff0Cbc47689732DEbd549AE",
  X402_FACILITATOR_URL: "https://x402.org/facilitator",
  UPSTREAM_DMARC_BASE: "https://sites.silentdirectivellc.com/dmarc/api",
  UPSTREAM_AEO_BASE: "https://sites.silentdirectivellc.com/aeopulse/api",
  STOREFRONT_URL: "https://bm6-agentrail.pages.dev",
  GITHUB_URL: "https://github.com/silentdirectivellc-hub/agentrail-mcp-x402",
  CONTACT_EMAIL: "ops@silentdirectivellc.com",
});

export const NON_GOV_DISCLOSURE =
  "Independent commercial API by Silent Directive LLC. Not affiliated with, endorsed by, or an official service of the U.S. SEC, Grants.gov, or any government agency (16 CFR 461.2).";

export const TOOL_CATALOG = Object.freeze({
  dns_check: {
    name: "dns_check",
    path: "/v1/dns-check",
    title: "Live DNS-over-HTTPS Inspector",
    description:
      "Query live DNS records (A, AAAA, MX, TXT, NS, CAA, CNAME, SOA, or ALL) via Cloudflare DNS-over-HTTPS with TTL and DNSSEC AD validation status.",
    priceUsd: "0.02",
    atomicUsdc: "20000",
    inputSchema: {
      type: "object",
      required: ["domain"],
      additionalProperties: false,
      properties: {
        domain: {
          type: "string",
          description: "Public domain name to query, e.g. cloudflare.com",
        },
        type: {
          type: "string",
          enum: ["ALL", "A", "AAAA", "MX", "TXT", "NS", "CAA", "CNAME", "SOA"],
          default: "ALL",
          description: "DNS record type or ALL for multi-record summary",
        },
      },
    },
  },
  dmarc_audit: {
    name: "dmarc_audit",
    path: "/v1/dmarc",
    title: "Email Deliverability & DMARC Stack Audit",
    description:
      "Audit a domain's SPF, DMARC policy, MX provider, common DKIM selectors, MTA-STS, and BIMI records with a 0-100 deliverability score and DNS fixes.",
    priceUsd: "0.05",
    atomicUsdc: "50000",
    inputSchema: {
      type: "object",
      required: ["domain"],
      additionalProperties: false,
      properties: {
        domain: {
          type: "string",
          description: "Public domain name to audit, e.g. stripe.com",
        },
      },
    },
  },
  aeo_audit: {
    name: "aeo_audit",
    path: "/v1/aeo",
    title: "AI-Search & Answer Engine Optimization (AEO) Audit",
    description:
      "Inspect robots.txt AI crawler policies (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot), llms.txt, sitemap.xml, JSON-LD schema, and page metadata with a 0-100 citation readiness score.",
    priceUsd: "0.08",
    atomicUsdc: "80000",
    inputSchema: {
      type: "object",
      required: ["domain"],
      additionalProperties: false,
      properties: {
        domain: {
          type: "string",
          description: "Public domain or HTTPS URL to audit, e.g. cloudflare.com",
        },
      },
    },
  },
  sec_form_d_search: {
    name: "sec_form_d_search",
    path: "/v1/sec-form-d",
    title: "SEC EDGAR Form D Private Placement Search",
    description:
      "Search recent U.S. SEC EDGAR Form D and Form D/A private capital raise filings by keyword, lookback days, and optional US state code.",
    priceUsd: "0.10",
    atomicUsdc: "100000",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        q: {
          type: "string",
          default: "software",
          description: "Keyword or issuer name to search across Form D filings",
        },
        days: {
          type: "integer",
          minimum: 1,
          maximum: 3650,
          default: 180,
          description: "Lookback window in days (default 180)",
        },
        state: {
          type: "string",
          description: "Optional 2-letter US state code filter, e.g. CA or TX",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          default: 10,
          description: "Maximum filings returned (1-25)",
        },
      },
    },
  },
  grants_gov_search: {
    name: "grants_gov_search",
    path: "/v1/grants",
    title: "Grants.gov Federal Opportunity Search",
    description:
      "Search live public federal grant opportunities from Grants.gov by keyword, status (posted, forecasted, closed), and agency code.",
    priceUsd: "0.06",
    atomicUsdc: "60000",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        q: {
          type: "string",
          default: "artificial intelligence",
          description: "Search keyword for federal grant synopses",
        },
        status: {
          type: "string",
          enum: ["posted", "forecasted", "closed", "archived"],
          default: "posted",
          description: "Opportunity status filter",
        },
        agency: {
          type: "string",
          description: "Optional agency code filter, e.g. NSF, HHS, DOE, DOD",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          default: 10,
          description: "Maximum opportunities returned (1-25)",
        },
      },
    },
  },
});

export const SUBSCRIPTION_PLANS = Object.freeze([
  {
    id: "free_keyless",
    name: "Keyless Free",
    priceUsdMonthly: 0,
    quota: "10 metered calls / UTC day / IP",
    channels: ["Direct HTTP", "Streamable-HTTP MCP"],
    authHeader: "None required",
  },
  {
    id: "x402_payg",
    name: "x402 Pay-Per-Call",
    priceUsdMonthly: 0,
    quota: "Unlimited metered calls, settled per request in Base USDC",
    priceRangeUsd: "$0.02 - $0.10 / call",
    network: "eip155:8453 (Base Mainnet)",
    asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    authHeader: "PAYMENT-SIGNATURE (x402 v2) or X-PAYMENT (x402 v1)",
  },
  {
    id: "starter_29",
    name: "Starter API Key",
    priceUsdMonthly: 29,
    quota: "5,000 metered calls / month",
    channels: ["MCPize", "RapidAPI", "Zyla API Hub"],
    authHeader: "X-API-Key: <key>",
  },
  {
    id: "growth_99",
    name: "Growth API Key",
    priceUsdMonthly: 99,
    quota: "30,000 metered calls / month",
    channels: ["MCPize", "RapidAPI", "Zyla API Hub"],
    authHeader: "X-API-Key: <key>",
  },
]);

const DNS_TYPE_MAP = Object.freeze({
  A: 1,
  NS: 2,
  CNAME: 5,
  SOA: 6,
  MX: 15,
  TXT: 16,
  AAAA: 28,
  CAA: 257,
});

const AI_BOTS = Object.freeze([
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Google-Extended",
  "CCBot",
]);

const COMMON_DKIM_SELECTORS = Object.freeze([
  "google",
  "selector1",
  "selector2",
  "default",
  "k1",
  "s1",
  "mail",
  "dkim",
]);

// In-isolate daily IP usage ledger (pruned automatically when UTC day rolls over)
const isolateUsage = {
  day: "",
  counts: new Map(),
};

export function resetIsolateUsageForTests() {
  isolateUsage.day = "";
  isolateUsage.counts.clear();
}

export function getConfig(env = {}) {
  const freeLimit = Number.parseInt(String(env.FREE_DAILY_LIMIT ?? DEFAULT_CONFIG.FREE_DAILY_LIMIT), 10);
  return {
    SERVICE_NAME: String(env.SERVICE_NAME || DEFAULT_CONFIG.SERVICE_NAME),
    SERVICE_VERSION: String(env.SERVICE_VERSION || DEFAULT_CONFIG.SERVICE_VERSION),
    FREE_DAILY_LIMIT: Number.isFinite(freeLimit) && freeLimit >= 0 ? freeLimit : DEFAULT_CONFIG.FREE_DAILY_LIMIT,
    X402_NETWORK: String(env.X402_NETWORK || DEFAULT_CONFIG.X402_NETWORK),
    X402_NETWORK_ALIAS: String(env.X402_NETWORK_ALIAS || DEFAULT_CONFIG.X402_NETWORK_ALIAS),
    X402_USDC_CONTRACT: String(env.X402_USDC_CONTRACT || DEFAULT_CONFIG.X402_USDC_CONTRACT),
    X402_PAY_TO: String(env.X402_PAY_TO || DEFAULT_CONFIG.X402_PAY_TO),
    X402_FACILITATOR_URL: String(env.X402_FACILITATOR_URL || DEFAULT_CONFIG.X402_FACILITATOR_URL),
    UPSTREAM_DMARC_BASE: String(env.UPSTREAM_DMARC_BASE || DEFAULT_CONFIG.UPSTREAM_DMARC_BASE).replace(/\/+$/, ""),
    UPSTREAM_AEO_BASE: String(env.UPSTREAM_AEO_BASE || DEFAULT_CONFIG.UPSTREAM_AEO_BASE).replace(/\/+$/, ""),
    STOREFRONT_URL: String(env.STOREFRONT_URL || DEFAULT_CONFIG.STOREFRONT_URL).replace(/\/+$/, ""),
    GITHUB_URL: String(env.GITHUB_URL || DEFAULT_CONFIG.GITHUB_URL).replace(/\/+$/, ""),
    CONTACT_EMAIL: String(env.CONTACT_EMAIL || DEFAULT_CONFIG.CONTACT_EMAIL),
  };
}

function utcDayInfo(nowMs = Date.now()) {
  const now = new Date(nowMs);
  const day = now.toISOString().slice(0, 10);
  const nextMidnightMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const resetEpoch = Math.floor(nextMidnightMs / 1000);
  const ttlSeconds = Math.max(60, Math.ceil((nextMidnightMs - nowMs) / 1000));
  return { day, resetEpoch, resetUtc: new Date(nextMidnightMs).toISOString(), ttlSeconds };
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-API-Key, X-RapidAPI-Key, X-RapidAPI-Proxy-Secret, X-Zyla-API-Key, X-PAYMENT, PAYMENT-SIGNATURE, X-Force-402, Mcp-Session-Id, MCP-Protocol-Version",
    "Access-Control-Expose-Headers":
      "X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-AgentRail-Tier, X-AgentRail-Cost-USDC, Mcp-Session-Id",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    ...extra,
  };
}

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: corsHeaders({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    }),
  });
}

function textResponse(body, status = 200, contentType = "text/plain; charset=utf-8", extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: corsHeaders({
      "Content-Type": contentType,
      ...extraHeaders,
    }),
  });
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64Utf8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function normalizePublicDomain(raw) {
  if (typeof raw !== "string") {
    return { ok: false, error: "Provide a valid public domain name, for example cloudflare.com." };
  }
  let candidate = raw.trim().toLowerCase();
  if (!candidate) {
    return { ok: false, error: "Provide a valid public domain name, for example cloudflare.com." };
  }
  if (/^[a-z][a-z0-9+.-]*:\/\//.test(candidate)) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { ok: false, error: "Only http and https URLs or public domain names are allowed." };
      }
      if (parsed.username || parsed.password) {
        return { ok: false, error: "Embedded URL credentials are not permitted." };
      }
      candidate = parsed.hostname.toLowerCase();
    } catch {
      return { ok: false, error: "Malformed URL provided." };
    }
  } else {
    candidate = candidate.split("/")[0].split("?")[0].split("#")[0].split(":")[0];
  }
  candidate = candidate.replace(/\.+$/, "");

  // SSRF / local / IP blocklist
  if (
    !candidate ||
    candidate.length > 253 ||
    candidate === "localhost" ||
    candidate.endsWith(".localhost") ||
    candidate.endsWith(".local") ||
    candidate.endsWith(".internal") ||
    candidate.endsWith(".arpa") ||
    candidate.endsWith(".lan") ||
    candidate.endsWith(".home") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(candidate) ||
    candidate.includes(":") ||
    candidate.startsWith("[")
  ) {
    return { ok: false, error: "Private, loopback, or IP-literal hosts are blocked." };
  }

  const labels = candidate.split(".");
  if (labels.length < 2) {
    return { ok: false, error: "Domain must contain a public top-level domain." };
  }
  const labelRe = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  for (const label of labels) {
    if (!labelRe.test(label)) {
      return { ok: false, error: "Domain contains invalid DNS label characters." };
    }
  }
  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,63}$/.test(tld) && !/^xn--[a-z0-9-]{2,59}$/.test(tld)) {
    return { ok: false, error: "Domain must end with a valid top-level domain." };
  }
  return { ok: true, domain: candidate };
}

function getClientIp(request) {
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  return "anonymous";
}

function parseSubscriberKeys(env = {}) {
  const keys = new Map();
  const raw = env.SUBSCRIBER_API_KEYS;
  if (typeof raw === "string" && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        for (const [k, v] of Object.entries(parsed)) {
          if (k) {
            keys.set(
              k,
              typeof v === "string"
                ? { tier: v, channel: "direct" }
                : { tier: v?.tier || "starter_29", channel: v?.channel || "direct" },
            );
          }
        }
      } catch {
        // Ignore malformed JSON secret; fail closed.
      }
    } else {
      for (const item of trimmed.split(",")) {
        const token = item.trim();
        if (token) keys.set(token, { tier: "starter_29", channel: "direct" });
      }
    }
  }
  return keys;
}

function constantTimeEquals(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function checkSubscriberAuth(request, env = {}) {
  // 1. RapidAPI proxy secret
  const rapidSecretHeader = request.headers.get("X-RapidAPI-Proxy-Secret");
  if (rapidSecretHeader) {
    if (env.RAPIDAPI_PROXY_SECRET && constantTimeEquals(rapidSecretHeader.trim(), String(env.RAPIDAPI_PROXY_SECRET).trim())) {
      const sub = request.headers.get("X-RapidAPI-Subscription") || "rapidapi";
      return { status: "authorized", tier: `rapidapi:${sub.toLowerCase()}`, channel: "rapidapi" };
    }
    return { status: "invalid", reason: "invalid_rapidapi_proxy_secret" };
  }

  // 2. Zyla API Hub proxy secret
  const zylaHeader = request.headers.get("X-Zyla-API-Key");
  if (zylaHeader) {
    if (env.ZYLA_PROXY_SECRET && constantTimeEquals(zylaHeader.trim(), String(env.ZYLA_PROXY_SECRET).trim())) {
      return { status: "authorized", tier: "zyla:subscriber", channel: "zyla" };
    }
    return { status: "invalid", reason: "invalid_zyla_key" };
  }

  // 3. Direct X-API-Key or Bearer token (MCPize / direct subscribers)
  let providedKey = request.headers.get("X-API-Key");
  if (!providedKey) {
    const auth = request.headers.get("Authorization") || "";
    if (auth.toLowerCase().startsWith("bearer ")) {
      providedKey = auth.slice(7).trim();
    }
  }
  if (!providedKey) {
    return { status: "none" };
  }

  const keyMap = parseSubscriberKeys(env);
  for (const [configuredKey, meta] of keyMap.entries()) {
    if (constantTimeEquals(providedKey.trim(), configuredKey)) {
      return { status: "authorized", tier: `${meta.channel}:${meta.tier}`, channel: meta.channel };
    }
  }
  return { status: "invalid", reason: "invalid_api_key" };
}

export function buildX402Challenge(tool, requestUrl, cfg, reason = "free_quota_exceeded") {
  const requirementV1 = {
    scheme: "exact",
    network: cfg.X402_NETWORK,
    networkAlias: cfg.X402_NETWORK_ALIAS,
    maxAmountRequired: tool.atomicUsdc,
    amount: tool.atomicUsdc,
    resource: requestUrl,
    description: `${tool.title} ($${tool.priceUsd} USDC on Base)`,
    mimeType: "application/json",
    payTo: cfg.X402_PAY_TO,
    maxTimeoutSeconds: 60,
    asset: cfg.X402_USDC_CONTRACT,
    extra: {
      name: "USD Coin",
      version: "2",
      decimals: 6,
      priceUsd: `$${tool.priceUsd}`,
      tool: tool.name,
    },
  };

  const payload = {
    x402Version: 1,
    error: "Payment Required",
    reason,
    message:
      reason === "free_quota_exceeded"
        ? `Daily free limit reached (${cfg.FREE_DAILY_LIMIT}/${cfg.FREE_DAILY_LIMIT} calls used today). Attach an x402 Base USDC PAYMENT-SIGNATURE header ($${tool.priceUsd} USDC) or a subscriber X-API-Key.`
        : `x402 payment authorization rejected (${reason}). Attach a valid Base USDC EIP-3009 authorization for $${tool.priceUsd} USDC.`,
    accepts: [requirementV1],
    fiatAlternatives: {
      header: "X-API-Key",
      plans: SUBSCRIPTION_PLANS.filter((p) => p.priceUsdMonthly > 0),
      storefront: cfg.STOREFRONT_URL,
    },
  };

  const v2HeaderObj = {
    x402Version: 2,
    resource: {
      url: requestUrl,
      description: requirementV1.description,
      mimeType: "application/json",
    },
    accepts: [
      {
        scheme: "exact",
        network: cfg.X402_NETWORK,
        amount: tool.atomicUsdc,
        asset: cfg.X402_USDC_CONTRACT,
        payTo: cfg.X402_PAY_TO,
        maxTimeoutSeconds: 60,
        extra: { name: "USD Coin", version: "2" },
      },
    ],
  };

  return {
    payload,
    paymentRequiredHeader: toBase64Utf8(JSON.stringify(v2HeaderObj)),
  };
}

export async function verifyX402Payment(rawHeader, tool, cfg, fetchImpl = fetch) {
  let decoded;
  try {
    const trimmed = rawHeader.trim();
    const jsonText = trimmed.startsWith("{") ? trimmed : fromBase64Utf8(trimmed);
    decoded = JSON.parse(jsonText);
  } catch {
    return { ok: false, reason: "malformed_payment_header" };
  }

  const network = String(decoded.network || decoded.accepted?.network || "").toLowerCase();
  if (network !== cfg.X402_NETWORK.toLowerCase() && network !== cfg.X402_NETWORK_ALIAS.toLowerCase()) {
    return { ok: false, reason: "wrong_network" };
  }

  const scheme = String(decoded.scheme || decoded.accepted?.scheme || "").toLowerCase();
  if (scheme !== "exact") {
    return { ok: false, reason: "unsupported_scheme" };
  }

  const asset = String(decoded.asset || decoded.accepted?.asset || cfg.X402_USDC_CONTRACT).toLowerCase();
  if (asset !== cfg.X402_USDC_CONTRACT.toLowerCase()) {
    return { ok: false, reason: "wrong_asset" };
  }

  const payload = decoded.payload || {};
  const auth = payload.authorization || {};
  const sig = String(payload.signature || "");

  const toAddr = String(auth.to || "").toLowerCase();
  if (!toAddr || toAddr !== cfg.X402_PAY_TO.toLowerCase()) {
    return { ok: false, reason: "invalid_recipient" };
  }

  const fromAddr = String(auth.from || "");
  if (!/^0x[0-9a-fA-F]{40}$/.test(fromAddr)) {
    return { ok: false, reason: "invalid_payer_address" };
  }

  let valueBig;
  try {
    valueBig = BigInt(String(auth.value ?? "0"));
  } catch {
    return { ok: false, reason: "invalid_amount" };
  }
  const requiredBig = BigInt(tool.atomicUsdc);
  if (valueBig < requiredBig) {
    return { ok: false, reason: "insufficient_amount" };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const validBefore = Number.parseInt(String(auth.validBefore ?? "0"), 10);
  const validAfter = Number.parseInt(String(auth.validAfter ?? "0"), 10);
  if (!Number.isFinite(validBefore) || validBefore <= nowSec) {
    return { ok: false, reason: "expired_authorization" };
  }
  if (Number.isFinite(validAfter) && validAfter > nowSec + 60) {
    return { ok: false, reason: "authorization_not_yet_valid" };
  }

  if (!/^0x[0-9a-fA-F]{130}$/.test(sig)) {
    return { ok: false, reason: "invalid_signature_format" };
  }

  const nonce = String(auth.nonce || "");
  if (!/^0x[0-9a-fA-F]{64}$/.test(nonce)) {
    return { ok: false, reason: "invalid_nonce_format" };
  }

  // Verify and settle via configured x402 facilitator
  const paymentRequirements = {
    scheme: "exact",
    network: cfg.X402_NETWORK,
    maxAmountRequired: tool.atomicUsdc,
    amount: tool.atomicUsdc,
    payTo: cfg.X402_PAY_TO,
    asset: cfg.X402_USDC_CONTRACT,
    maxTimeoutSeconds: 60,
    extra: { name: "USD Coin", version: "2" },
  };

  try {
    const verifyRes = await fetchImpl(`${cfg.X402_FACILITATOR_URL.replace(/\/+$/, "")}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        x402Version: decoded.x402Version || 1,
        paymentPayload: decoded,
        paymentRequirements,
      }),
    });
    if (!verifyRes.ok) {
      return { ok: false, reason: `facilitator_verify_http_${verifyRes.status}` };
    }
    const verifyJson = await verifyRes.json();
    if (!verifyJson.isValid) {
      return { ok: false, reason: verifyJson.invalidReason || "facilitator_rejected" };
    }

    let settlement = { settled: false, transaction: null, network: cfg.X402_NETWORK };
    try {
      const settleRes = await fetchImpl(`${cfg.X402_FACILITATOR_URL.replace(/\/+$/, "")}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          x402Version: decoded.x402Version || 1,
          paymentPayload: decoded,
          paymentRequirements,
        }),
      });
      if (settleRes.ok) {
        const settleJson = await settleRes.json();
        settlement = {
          settled: Boolean(settleJson.success ?? true),
          transaction: settleJson.transaction || settleJson.txHash || null,
          network: settleJson.network || cfg.X402_NETWORK,
        };
      }
    } catch {
      // Settlement retry can proceed asynchronously if facilitator verify already succeeded.
    }

    return {
      ok: true,
      payer: fromAddr,
      amountAtomic: valueBig.toString(),
      settlement,
      paymentResponseHeader: toBase64Utf8(
        JSON.stringify({
          success: true,
          network: settlement.network,
          transaction: settlement.transaction,
          payer: fromAddr,
          amount: tool.atomicUsdc,
        }),
      ),
    };
  } catch {
    return { ok: false, reason: "facilitator_unreachable" };
  }
}

async function consumeFreeQuota(ip, cfg) {
  const { day, resetEpoch, ttlSeconds } = utcDayInfo();
  if (isolateUsage.day !== day) {
    isolateUsage.day = day;
    isolateUsage.counts.clear();
  }

  let used = isolateUsage.counts.get(ip) || 0;
  const cacheKeyUrl = `https://quota.agentrail.internal/v1/${day}/${encodeURIComponent(ip)}`;

  // Merge with Cloudflare Cache API counter when available on custom domains
  let cfCache = null;
  try {
    if (typeof caches !== "undefined" && caches?.default) {
      cfCache = caches.default;
      const hit = await cfCache.match(cacheKeyUrl);
      if (hit) {
        const cached = await hit.json();
        if (typeof cached?.used === "number" && cached.used > used) {
          used = cached.used;
        }
      }
    }
  } catch {
    cfCache = null;
  }

  if (used >= cfg.FREE_DAILY_LIMIT) {
    return {
      allowed: false,
      limit: cfg.FREE_DAILY_LIMIT,
      used,
      remaining: 0,
      resetEpoch,
    };
  }

  const nextUsed = used + 1;
  isolateUsage.counts.set(ip, nextUsed);

  if (cfCache) {
    try {
      await cfCache.put(
        cacheKeyUrl,
        new Response(JSON.stringify({ used: nextUsed, day }), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${ttlSeconds}`,
          },
        }),
      );
    } catch {
      // Ignore cache write errors in local/workers.dev runtimes.
    }
  }

  return {
    allowed: true,
    limit: cfg.FREE_DAILY_LIMIT,
    used: nextUsed,
    remaining: Math.max(0, cfg.FREE_DAILY_LIMIT - nextUsed),
    resetEpoch,
  };
}

async function authorizeMeteredCall(request, tool, cfg, env, fetchImpl) {
  const url = new URL(request.url);
  const force402 =
    request.headers.get("X-Force-402") === "1" || url.searchParams.get("x402_quote") === "1";

  // 1. Check API key / marketplace proxy auth first
  const subAuth = checkSubscriberAuth(request, env);
  if (subAuth.status === "authorized") {
    return {
      ok: true,
      tier: subAuth.tier,
      headers: {
        "X-AgentRail-Tier": subAuth.tier,
        "X-AgentRail-Cost-USDC": "0.00",
      },
    };
  }
  if (subAuth.status === "invalid") {
    return {
      ok: false,
      response: jsonResponse(
        {
          ok: false,
          error: "unauthorized",
          reason: subAuth.reason,
          message:
            "Invalid API key or marketplace secret. Use a valid subscriber X-API-Key, omit the header to use 10 free calls/day, or attach an x402 Base USDC PAYMENT-SIGNATURE header.",
          storefront: cfg.STOREFRONT_URL,
        },
        401,
      ),
    };
  }

  // 2. Check x402 payment header (v2 PAYMENT-SIGNATURE or v1 X-PAYMENT)
  const paymentHeader =
    request.headers.get("PAYMENT-SIGNATURE") || request.headers.get("X-PAYMENT") || "";
  if (paymentHeader.trim()) {
    const verification = await verifyX402Payment(paymentHeader, tool, cfg, fetchImpl);
    if (!verification.ok) {
      const challenge = buildX402Challenge(tool, request.url, cfg, verification.reason);
      return {
        ok: false,
        x402Challenge: challenge,
        response: jsonResponse(challenge.payload, 402, {
          "PAYMENT-REQUIRED": challenge.paymentRequiredHeader,
          "X-AgentRail-Tier": "x402:payment_required",
          "X-AgentRail-Cost-USDC": tool.priceUsd,
        }),
      };
    }
    return {
      ok: true,
      tier: "x402:base_usdc",
      headers: {
        "X-AgentRail-Tier": "x402:base_usdc",
        "X-AgentRail-Cost-USDC": tool.priceUsd,
        "PAYMENT-RESPONSE": verification.paymentResponseHeader,
      },
      payment: verification,
    };
  }

  // 3. Explicit x402 quote probe for developer / integrator testing
  if (force402) {
    const challenge = buildX402Challenge(tool, request.url, cfg, "x402_quote_requested");
    return {
      ok: false,
      x402Challenge: challenge,
      response: jsonResponse(challenge.payload, 402, {
        "PAYMENT-REQUIRED": challenge.paymentRequiredHeader,
        "X-AgentRail-Tier": "x402:quote",
        "X-AgentRail-Cost-USDC": tool.priceUsd,
      }),
    };
  }

  // 4. Keyless free tier (10 calls / UTC day / IP)
  const ip = getClientIp(request);
  const quota = await consumeFreeQuota(ip, cfg);
  if (!quota.allowed) {
    const challenge = buildX402Challenge(tool, request.url, cfg, "free_quota_exceeded");
    return {
      ok: false,
      x402Challenge: challenge,
      response: jsonResponse(challenge.payload, 402, {
        "PAYMENT-REQUIRED": challenge.paymentRequiredHeader,
        "X-RateLimit-Limit": String(quota.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(quota.resetEpoch),
        "X-AgentRail-Tier": "free_exhausted",
        "X-AgentRail-Cost-USDC": tool.priceUsd,
      }),
    };
  }

  return {
    ok: true,
    tier: "free_keyless",
    quota,
    headers: {
      "X-RateLimit-Limit": String(quota.limit),
      "X-RateLimit-Remaining": String(quota.remaining),
      "X-RateLimit-Reset": String(quota.resetEpoch),
      "X-AgentRail-Tier": "free_keyless",
      "X-AgentRail-Cost-USDC": "0.00",
    },
  };
}

async function fetchWithTimeout(fetchImpl, url, init = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function queryCloudflareDoh(name, type, fetchImpl = fetch) {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
  const res = await fetchWithTimeout(
    fetchImpl,
    url,
    {
      headers: {
        Accept: "application/dns-json",
        "User-Agent": "AgentRail/1.0 (+https://bm6-agentrail.pages.dev)",
      },
    },
    6000,
  );
  if (!res.ok) {
    throw new Error(`DoH HTTP ${res.status}`);
  }
  const data = await res.json();
  const answers = Array.isArray(data.Answer)
    ? data.Answer.map((a) => ({
        name: a.name,
        type: a.type,
        ttl: a.TTL,
        data: String(a.data || "").replace(/^"|"$/g, "").replace(/"\s+"/g, ""),
      }))
    : [];
  return {
    statusCode: data.Status ?? -1,
    dnssecValidated: Boolean(data.AD),
    answers,
  };
}

export async function runDnsCheck(args, fetchImpl = fetch) {
  const norm = normalizePublicDomain(args.domain);
  if (!norm.ok) {
    return { ok: false, status: 400, error: "invalid_domain", message: norm.error };
  }
  const domain = norm.domain;
  const reqType = String(args.type || "ALL").toUpperCase();
  if (reqType !== "ALL" && !DNS_TYPE_MAP[reqType]) {
    return {
      ok: false,
      status: 400,
      error: "invalid_record_type",
      message: `Supported record types: ALL, ${Object.keys(DNS_TYPE_MAP).join(", ")}`,
    };
  }

  const typesToQuery = reqType === "ALL" ? ["A", "AAAA", "MX", "TXT", "NS", "CAA"] : [reqType];
  const results = {};
  let dnssecValidated = false;
  await Promise.all(
    typesToQuery.map(async (t) => {
      try {
        const q = await queryCloudflareDoh(domain, t, fetchImpl);
        if (q.dnssecValidated) dnssecValidated = true;
        results[t] = q.answers;
      } catch (err) {
        results[t] = { error: String(err?.message || err) };
      }
    }),
  );

  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      tool: "dns_check",
      domain,
      queryType: reqType,
      resolver: "cloudflare-dns.com (DoH)",
      dnssecValidated,
      records: results,
      checkedAtUtc: new Date().toISOString(),
    },
  };
}

function classifyMxProvider(mxRecords) {
  const joined = mxRecords.map((m) => m.data.toLowerCase()).join(" ");
  if (!joined) return "none";
  if (joined.includes("google.com") || joined.includes("googlemail.com")) return "Google Workspace";
  if (joined.includes("protection.outlook.com")) return "Microsoft 365";
  if (joined.includes("pphosted.com")) return "Proofpoint";
  if (joined.includes("mimecast.com")) return "Mimecast";
  if (joined.includes("zoho.com") || joined.includes("zoho.eu")) return "Zoho Mail";
  if (joined.includes("protonmail.ch")) return "Proton Mail";
  if (joined.includes("fastmail") || joined.includes("messagingengine.com")) return "Fastmail";
  if (joined.includes("mailgun.org")) return "Mailgun";
  if (joined.includes("cloudflare.net")) return "Cloudflare Email Routing";
  return "Custom / Other";
}

function parseDmarcTagMap(record) {
  const tags = {};
  for (const part of record.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim().toLowerCase();
      const v = part.slice(idx + 1).trim();
      if (k) tags[k] = v;
    }
  }
  return tags;
}

export async function runDmarcAudit(args, cfg, fetchImpl = fetch) {
  const norm = normalizePublicDomain(args.domain);
  if (!norm.ok) {
    return { ok: false, status: 400, error: "invalid_domain", message: norm.error };
  }
  const domain = norm.domain;
  let upstreamNote = "not_called";

  // 1. Attempt live upstream proxy (/dmarc/api/audit)
  try {
    const upRes = await fetchWithTimeout(
      fetchImpl,
      `${cfg.UPSTREAM_DMARC_BASE}/audit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "AgentRail-Worker/1.0",
          "X-AgentRail-Proxy": "1",
        },
        body: JSON.stringify({ domain }),
      },
      5500,
    );
    const upJson = await upRes.json().catch(() => null);
    if (upRes.ok && upJson && upJson.ok === true) {
      return {
        ok: true,
        status: 200,
        data: {
          ok: true,
          tool: "dmarc_audit",
          domain,
          source: "upstream_dmarc_api",
          upstreamEndpoint: `${cfg.UPSTREAM_DMARC_BASE}/audit`,
          audit: upJson,
          checkedAtUtc: new Date().toISOString(),
        },
      };
    }
    upstreamNote = upJson?.error || `http_${upRes.status}`;
  } catch (err) {
    upstreamNote = `timeout_or_error:${String(err?.message || "fetch_failed").slice(0, 60)}`;
  }

  // 2. Resilient native Cloudflare Edge live DoH audit
  const [txtQ, dmarcQ, mxQ, mtaStsQ, bimiQ, ...dkimResults] = await Promise.all([
    queryCloudflareDoh(domain, "TXT", fetchImpl).catch(() => ({ answers: [], dnssecValidated: false })),
    queryCloudflareDoh(`_dmarc.${domain}`, "TXT", fetchImpl).catch(() => ({ answers: [] })),
    queryCloudflareDoh(domain, "MX", fetchImpl).catch(() => ({ answers: [] })),
    queryCloudflareDoh(`_mta-sts.${domain}`, "TXT", fetchImpl).catch(() => ({ answers: [] })),
    queryCloudflareDoh(`default._bimi.${domain}`, "TXT", fetchImpl).catch(() => ({ answers: [] })),
    ...COMMON_DKIM_SELECTORS.map(async (sel) => {
      try {
        const res = await queryCloudflareDoh(`${sel}._domainkey.${domain}`, "TXT", fetchImpl);
        const rec = res.answers.find((a) => a.data.toLowerCase().includes("v=dkim1") || a.data.includes("p="));
        return rec ? { selector: sel, found: true, preview: rec.data.slice(0, 96) } : null;
      } catch {
        return null;
      }
    }),
  ]);

  const spfRecords = txtQ.answers.map((a) => a.data).filter((t) => /^v=spf1(\s|$)/i.test(t));
  const dmarcRecords = dmarcQ.answers.map((a) => a.data).filter((t) => /^v=dmarc1(\s|;|$)/i.test(t));
  const mtaStsRecord = mtaStsQ.answers.map((a) => a.data).find((t) => /^v=stsv1/i.test(t)) || null;
  const bimiRecord = bimiQ.answers.map((a) => a.data).find((t) => /^v=bimi1/i.test(t)) || null;
  const dkimFound = dkimResults.filter(Boolean);

  const spf = spfRecords[0] || null;
  const dmarc = dmarcRecords[0] || null;
  const dmarcTags = dmarc ? parseDmarcTagMap(dmarc) : {};
  const dmarcPolicy = (dmarcTags.p || "missing").toLowerCase();

  let score = 0;
  const issues = [];
  const fixes = [];

  if (mxQ.answers.length > 0) {
    score += 15;
  } else {
    issues.push("No MX records detected.");
  }

  if (spfRecords.length === 1) {
    score += 25;
    if (/\+all/i.test(spf)) {
      score -= 15;
      issues.push("SPF uses +all which allows any host to spoof this domain.");
      fixes.push("Replace +all with ~all or -all in your root TXT SPF record.");
    } else if (/~all|-all/i.test(spf)) {
      score += 5;
    } else {
      issues.push("SPF record lacks a strict ~all or -all terminal mechanism.");
      fixes.push("End your SPF record with ~all (softfail) or -all (hardfail).");
    }
  } else if (spfRecords.length > 1) {
    score += 5;
    issues.push(`Multiple SPF records detected (${spfRecords.length}); RFC 7208 allows exactly one.`);
    fixes.push("Merge all SPF include mechanisms into a single v=spf1 TXT record.");
  } else {
    issues.push("Missing SPF TXT record.");
    fixes.push("Publish a root TXT record: v=spf1 include:<your-mail-provider> ~all");
  }

  if (dmarcRecords.length === 1) {
    if (dmarcPolicy === "reject") score += 35;
    else if (dmarcPolicy === "quarantine") score += 28;
    else if (dmarcPolicy === "none") {
      score += 15;
      issues.push("DMARC policy is p=none (monitoring only, does not block spoofing).");
      fixes.push("Upgrade _dmarc TXT policy from p=none to p=quarantine, then p=reject.");
    }
    if (!dmarcTags.rua) {
      issues.push("DMARC record has no rua aggregate reporting address.");
      fixes.push(`Add rua=mailto:dmarc@${domain} to _dmarc.${domain} TXT record.`);
    } else {
      score += 5;
    }
  } else if (dmarcRecords.length > 1) {
    issues.push("Multiple DMARC records found; receivers ignore ambiguous _dmarc records.");
    fixes.push("Keep exactly one v=DMARC1 TXT record at _dmarc." + domain);
  } else {
    issues.push("Missing _dmarc TXT record.");
    fixes.push(`Publish _dmarc.${domain} TXT: v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; pct=100`);
  }

  if (dkimFound.length > 0) {
    score += 10;
  } else {
    issues.push("No common DKIM selector detected (checked 8 standard selectors).");
    fixes.push("Verify DKIM signing is active in your ESP/workspace admin console.");
  }

  if (mtaStsRecord) score += 3;
  if (bimiRecord) score += 2;
  score = Math.max(0, Math.min(100, score));
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";

  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      tool: "dmarc_audit",
      domain,
      source: "edge_live_doh",
      upstreamNote,
      score,
      grade,
      mx: {
        count: mxQ.answers.length,
        provider: classifyMxProvider(mxQ.answers),
        records: mxQ.answers.map((a) => a.data),
      },
      spf: {
        present: spfRecords.length > 0,
        recordCount: spfRecords.length,
        record: spf,
      },
      dmarc: {
        present: dmarcRecords.length > 0,
        policy: dmarcPolicy,
        rua: dmarcTags.rua || null,
        pct: dmarcTags.pct || "100",
        record: dmarc,
      },
      dkim: {
        checkedSelectors: COMMON_DKIM_SELECTORS,
        foundCount: dkimFound.length,
        selectorsFound: dkimFound,
      },
      mtaSts: { present: Boolean(mtaStsRecord), record: mtaStsRecord },
      bimi: { present: Boolean(bimiRecord), record: bimiRecord },
      dnssecValidated: Boolean(txtQ.dnssecValidated),
      issues,
      recommendedFixes: fixes,
      checkedAtUtc: new Date().toISOString(),
    },
  };
}

function parseRobotsForBots(robotsText) {
  const lines = robotsText.split(/\r?\n/).map((l) => l.replace(/#.*$/, "").trim());
  const rulesByAgent = {};
  let currentAgents = [];
  let seenRuleInGroup = false;
  for (const line of lines) {
    if (!line) {
      currentAgents = [];
      seenRuleInGroup = false;
      continue;
    }
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      if (seenRuleInGroup) {
        currentAgents = [];
        seenRuleInGroup = false;
      }
      const ag = val.toLowerCase();
      currentAgents.push(ag);
      if (!rulesByAgent[ag]) rulesByAgent[ag] = [];
    } else if ((key === "disallow" || key === "allow") && currentAgents.length > 0) {
      seenRuleInGroup = true;
      for (const ag of currentAgents) {
        rulesByAgent[ag].push({ directive: key, path: val });
      }
    }
  }

  const wildcardRules = rulesByAgent["*"] || [];
  const wildcardBlocked = wildcardRules.some((r) => r.directive === "disallow" && r.path === "/");
  const matrix = {};
  for (const bot of AI_BOTS) {
    const specific = rulesByAgent[bot.toLowerCase()];
    if (specific && specific.length > 0) {
      const disallowsRoot = specific.some((r) => r.directive === "disallow" && r.path === "/");
      const allowsRoot = specific.some((r) => r.directive === "allow" && (r.path === "/" || r.path === ""));
      matrix[bot] = disallowsRoot && !allowsRoot ? "blocked" : "allowed";
    } else {
      matrix[bot] = wildcardBlocked ? "blocked_by_wildcard" : "allowed";
    }
  }
  return matrix;
}

function extractHtmlSignals(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 180) : null;
  const metaDescMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const metaDescription = metaDescMatch ? metaDescMatch[1].trim().slice(0, 260) : null;
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? h1Match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) : null;
  const hasOg = /property=["']og:(title|description)["']/i.test(html);

  const schemaTypes = new Set();
  const ldRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  let ldCount = 0;
  while ((m = ldRegex.exec(html)) !== null && ldCount < 10) {
    ldCount += 1;
    try {
      const parsed = JSON.parse(m[1].trim());
      const collect = (node) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        if (typeof node["@type"] === "string") schemaTypes.add(node["@type"]);
        else if (Array.isArray(node["@type"])) {
          node["@type"].forEach((t) => typeof t === "string" && schemaTypes.add(t));
        }
        if (Array.isArray(node["@graph"])) collect(node["@graph"]);
      };
      collect(parsed);
    } catch {
      // Ignore invalid JSON-LD block.
    }
  }

  return {
    title,
    metaDescription,
    canonical: canonicalMatch ? canonicalMatch[1].trim() : null,
    h1,
    hasOpenGraph: hasOg,
    jsonLdBlockCount: ldCount,
    schemaTypes: Array.from(schemaTypes),
  };
}

export async function runAeoAudit(args, cfg, fetchImpl = fetch) {
  const norm = normalizePublicDomain(args.domain || args.url);
  if (!norm.ok) {
    return { ok: false, status: 400, error: "invalid_domain", message: norm.error };
  }
  const domain = norm.domain;
  let upstreamNote = "not_called";

  // 1. Attempt live upstream AEOPulse proxy
  try {
    const upRes = await fetchWithTimeout(
      fetchImpl,
      `${cfg.UPSTREAM_AEO_BASE}/audit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "AgentRail-Worker/1.0",
          "X-AgentRail-Proxy": "1",
        },
        body: JSON.stringify({ domain }),
      },
      6000,
    );
    const upJson = await upRes.json().catch(() => null);
    if (upRes.ok && upJson && upJson.ok === true) {
      return {
        ok: true,
        status: 200,
        data: {
          ok: true,
          tool: "aeo_audit",
          domain,
          source: "upstream_aeopulse_api",
          upstreamEndpoint: `${cfg.UPSTREAM_AEO_BASE}/audit`,
          audit: upJson,
          checkedAtUtc: new Date().toISOString(),
        },
      };
    }
    upstreamNote = upJson?.error || `http_${upRes.status}`;
  } catch (err) {
    upstreamNote = `timeout_or_error:${String(err?.message || "fetch_failed").slice(0, 60)}`;
  }

  // 2. Resilient native Cloudflare Edge live AEO crawl
  const base = `https://${domain}`;
  const reqHeaders = {
    "User-Agent": "Mozilla/5.0 (compatible; AgentRailBot/1.0; +https://bm6-agentrail.pages.dev)",
    Accept: "text/html,text/plain,application/xml;q=0.9,*/*;q=0.8",
  };

  const safeFetchText = async (url, maxBytes = 120000) => {
    try {
      const r = await fetchWithTimeout(fetchImpl, url, { headers: reqHeaders, redirect: "follow" }, 5500);
      const ct = r.headers.get("content-type") || "";
      const txt = r.ok ? (await r.text()).slice(0, maxBytes) : "";
      return { ok: r.ok, status: r.status, contentType: ct, text: txt };
    } catch (err) {
      return { ok: false, status: 0, contentType: "", text: "", error: String(err?.message || err) };
    }
  };

  const [home, robots, llms, sitemap] = await Promise.all([
    safeFetchText(`${base}/`),
    safeFetchText(`${base}/robots.txt`, 40000),
    safeFetchText(`${base}/llms.txt`, 40000),
    safeFetchText(`${base}/sitemap.xml`, 30000),
  ]);

  const aiCrawlers = robots.ok
    ? parseRobotsForBots(robots.text)
    : Object.fromEntries(AI_BOTS.map((b) => [b, "allowed_default"]));
  const allowedBots = Object.values(aiCrawlers).filter((v) => v.startsWith("allowed")).length;
  const htmlSignals = home.ok ? extractHtmlSignals(home.text) : null;
  const hasRealLlmsTxt =
    llms.ok &&
    llms.text.trim().length >= 40 &&
    !llms.contentType.toLowerCase().includes("text/html") &&
    !/<!doctype html|<html/i.test(llms.text.slice(0, 200));
  const hasSitemap =
    sitemap.ok && (/<urlset|<sitemapindex/i.test(sitemap.text) || sitemap.contentType.includes("xml"));

  let score = 0;
  const recommendations = [];

  if (home.ok) score += 15;
  else recommendations.push(`Homepage ${base}/ did not return HTTP 200 (status ${home.status}).`);

  if (robots.ok) score += 10;
  else recommendations.push("Publish a clean /robots.txt explicitly declaring AI search crawler policy.");

  score += Math.round((allowedBots / AI_BOTS.length) * 20);
  if (allowedBots < AI_BOTS.length) {
    recommendations.push(
      `One or more AI search crawlers are blocked in robots.txt (${allowedBots}/${AI_BOTS.length} allowed).`,
    );
  }

  if (hasRealLlmsTxt) score += 20;
  else recommendations.push("Publish a plain-text /llms.txt guide summarizing products, pricing, and canonical URLs.");

  if (hasSitemap) score += 10;
  else recommendations.push("Publish a valid XML /sitemap.xml for structured discovery.");

  if (htmlSignals) {
    if (htmlSignals.title) score += 5;
    if (htmlSignals.metaDescription) score += 5;
    if (htmlSignals.h1) score += 3;
    if (htmlSignals.canonical) score += 2;
    if (htmlSignals.jsonLdBlockCount > 0) score += 10;
    else recommendations.push("Add Schema.org JSON-LD (Organization, SoftwareApplication, FAQPage) to homepage HTML.");
  }

  score = Math.max(0, Math.min(100, score));
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";

  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      tool: "aeo_audit",
      domain,
      source: "edge_live_crawl",
      upstreamNote,
      score,
      grade,
      checks: {
        homepageHttpStatus: home.status,
        robotsTxtPresent: robots.ok,
        llmsTxtPresent: hasRealLlmsTxt,
        llmsTxtBytes: hasRealLlmsTxt ? llms.text.length : 0,
        sitemapXmlPresent: hasSitemap,
        aiCrawlersAllowed: `${allowedBots}/${AI_BOTS.length}`,
      },
      aiCrawlers,
      htmlSignals,
      recommendations,
      checkedAtUtc: new Date().toISOString(),
    },
  };
}

export async function runSecFormDSearch(args, cfg, fetchImpl = fetch) {
  const q = String(args.q || "software").trim().slice(0, 120);
  const days = Math.max(1, Math.min(3650, Number.parseInt(String(args.days ?? "180"), 10) || 180));
  const limit = Math.max(1, Math.min(25, Number.parseInt(String(args.limit ?? "10"), 10) || 10));
  const stateFilter = String(args.state || "").trim().toUpperCase();

  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - days * 86400 * 1000);
  const startStr = startDate.toISOString().slice(0, 10);
  const endStr = endDate.toISOString().slice(0, 10);

  const fetchSize = stateFilter ? Math.min(50, limit * 4) : Math.min(30, limit * 2);
  const edgarUrl =
    `https://efts.sec.gov/LATEST/search-index?q=${encodeURIComponent(`"${q}"`)}` +
    `&forms=D,D/A&dateRange=custom&startdt=${startStr}&enddt=${endStr}&from=0&size=${fetchSize}`;

  const res = await fetchWithTimeout(
    fetchImpl,
    edgarUrl,
    {
      headers: {
        "User-Agent": `AgentRail/1.0 (${cfg.CONTACT_EMAIL})`,
        Accept: "application/json",
      },
    },
    9000,
  );
  if (!res.ok) {
    return {
      ok: false,
      status: 502,
      error: "upstream_sec_edgar_error",
      message: `SEC EDGAR EFTS returned HTTP ${res.status}`,
    };
  }
  const raw = await res.json();
  const hits = Array.isArray(raw?.hits?.hits) ? raw.hits.hits : [];
  let filings = hits.map((h) => {
    const s = h._source || {};
    const cikRaw = Array.isArray(s.ciks) && s.ciks[0] ? String(s.ciks[0]) : "";
    const cikNumeric = cikRaw.replace(/^0+/, "") || cikRaw;
    const adsh = String(s.adsh || "");
    const adshNoDash = adsh.replace(/-/g, "");
    const secFilingUrl =
      cikNumeric && adshNoDash
        ? `https://www.sec.gov/Archives/edgar/data/${cikNumeric}/${adshNoDash}/${adsh}-index.htm`
        : "https://www.sec.gov/edgar/searchedgar/companysearch";
    return {
      issuer: Array.isArray(s.display_names) ? s.display_names[0] : "Unknown Issuer",
      cik: cikRaw,
      form: s.form || "D",
      fileDate: s.file_date || null,
      bizLocations: Array.isArray(s.biz_locations) ? s.biz_locations : [],
      bizStates: Array.isArray(s.biz_states) ? s.biz_states : [],
      accessionNumber: adsh,
      secFilingUrl,
    };
  });

  if (stateFilter) {
    filings = filings.filter((f) =>
      f.bizStates.some((st) => String(st).toUpperCase() === stateFilter),
    );
  }
  filings.sort((a, b) => String(b.fileDate || "").localeCompare(String(a.fileDate || "")));
  filings = filings.slice(0, limit);

  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      tool: "sec_form_d_search",
      query: q,
      dateWindow: { startDate: startStr, endDate: endStr, days },
      stateFilter: stateFilter || null,
      totalMatchedInWindow: raw?.hits?.total?.value ?? filings.length,
      returnedCount: filings.length,
      filings,
      source: "efts.sec.gov (public SEC EDGAR EFTS)",
      disclosure: NON_GOV_DISCLOSURE,
      checkedAtUtc: new Date().toISOString(),
    },
  };
}

export async function runGrantsGovSearch(args, fetchImpl = fetch) {
  const q = String(args.q || "artificial intelligence").trim().slice(0, 120);
  const status = ["posted", "forecasted", "closed", "archived"].includes(String(args.status || "").toLowerCase())
    ? String(args.status).toLowerCase()
    : "posted";
  const agency = String(args.agency || "").trim().toUpperCase();
  const limit = Math.max(1, Math.min(25, Number.parseInt(String(args.limit ?? "10"), 10) || 10));

  const payload = {
    keyword: q,
    oppStatuses: status,
    rows: limit,
    ...(agency ? { agencies: agency } : {}),
  };

  const res = await fetchWithTimeout(
    fetchImpl,
    "https://api.grants.gov/v1/api/search2",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "AgentRail/1.0 (+https://bm6-agentrail.pages.dev)",
      },
      body: JSON.stringify(payload),
    },
    9000,
  );
  if (!res.ok) {
    return {
      ok: false,
      status: 502,
      error: "upstream_grants_gov_error",
      message: `Grants.gov API returned HTTP ${res.status}`,
    };
  }
  const raw = await res.json();
  const hits = Array.isArray(raw?.data?.oppHits) ? raw.data.oppHits : [];
  const opportunities = hits.slice(0, limit).map((h) => ({
    id: String(h.id || ""),
    opportunityNumber: h.number || "",
    title: h.title || "",
    agencyCode: h.agencyCode || "",
    agency: h.agency || "",
    status: h.oppStatus || status,
    openDate: h.openDate || null,
    closeDate: h.closeDate || null,
    cfdaAlnCodes: Array.isArray(h.cfdaList) ? h.cfdaList : [],
    grantsGovUrl: h.id ? `https://www.grants.gov/search-results-detail/${h.id}` : "https://www.grants.gov",
  }));

  return {
    ok: true,
    status: 200,
    data: {
      ok: true,
      tool: "grants_gov_search",
      query: q,
      statusFilter: status,
      agencyFilter: agency || null,
      totalMatched: raw?.data?.hitCount ?? opportunities.length,
      returnedCount: opportunities.length,
      opportunities,
      source: "api.grants.gov/v1/api/search2 (public Grants.gov API)",
      disclosure: NON_GOV_DISCLOSURE,
      checkedAtUtc: new Date().toISOString(),
    },
  };
}

async function executeTool(toolName, args, cfg, fetchImpl) {
  switch (toolName) {
    case "dns_check":
      return runDnsCheck(args, fetchImpl);
    case "dmarc_audit":
      return runDmarcAudit(args, cfg, fetchImpl);
    case "aeo_audit":
      return runAeoAudit(args, cfg, fetchImpl);
    case "sec_form_d_search":
      return runSecFormDSearch(args, cfg, fetchImpl);
    case "grants_gov_search":
      return runGrantsGovSearch(args, fetchImpl);
    default:
      return { ok: false, status: 404, error: "unknown_tool", message: `Unknown tool: ${toolName}` };
  }
}

export function buildOpenApiSpec(origin, cfg) {
  return {
    openapi: "3.1.0",
    info: {
      title: "AgentRail Micro-API & Remote MCP Suite",
      version: cfg.SERVICE_VERSION,
      summary: "Live DNS, DMARC, AEO, SEC Form D, and Grants.gov endpoints with x402 Base USDC and API key metering",
      description:
        "Stateless edge API and Streamable-HTTP MCP server for AI agents and developer pipelines. Includes 10 free keyless calls/day/IP, HTTP 402 Base USDC per-call settlement ($0.02-$0.10), and fiat API key tiers ($29/$99/mo via MCPize, RapidAPI, and Zyla). " +
        NON_GOV_DISCLOSURE,
      contact: {
        name: "Silent Directive LLC",
        url: cfg.STOREFRONT_URL,
        email: cfg.CONTACT_EMAIL,
      },
      license: { name: "MIT", url: `${cfg.GITHUB_URL}/blob/main/LICENSE` },
    },
    servers: [{ url: origin, description: "Cloudflare Workers global edge" }],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "X-API-Key",
          description: "Subscriber API key issued via MCPize or direct Starter ($29/mo) / Growth ($99/mo) plans",
        },
        RapidAPIProxySecret: {
          type: "apiKey",
          in: "header",
          name: "X-RapidAPI-Proxy-Secret",
          description: "Verified RapidAPI gateway secret header",
        },
        ZylaApiKey: {
          type: "apiKey",
          in: "header",
          name: "X-Zyla-API-Key",
          description: "Verified Zyla API Hub gateway header",
        },
        X402PaymentSignature: {
          type: "apiKey",
          in: "header",
          name: "PAYMENT-SIGNATURE",
          description: `Base64-encoded x402 EIP-3009 Base USDC authorization (asset ${cfg.X402_USDC_CONTRACT}, network ${cfg.X402_NETWORK})`,
        },
      },
    },
    paths: {
      "/v1/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health, x402 settlement parameters, and tool catalog",
          responses: { "200": { description: "Healthy edge gateway metadata" } },
        },
      },
      "/v1/dns-check": {
        get: {
          operationId: "dnsCheckGet",
          summary: "Live Cloudflare DNS-over-HTTPS record lookup ($0.02 USDC after 10 free/day)",
          "x-x402": { priceUsd: "0.02", atomicUsdc: "20000", network: cfg.X402_NETWORK, asset: cfg.X402_USDC_CONTRACT },
          parameters: [
            { name: "domain", in: "query", required: true, schema: { type: "string", example: "cloudflare.com" } },
            {
              name: "type",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["ALL", "A", "AAAA", "MX", "TXT", "NS", "CAA", "CNAME", "SOA"], default: "ALL" },
            },
          ],
          responses: {
            "200": { description: "DNS record summary with DNSSEC AD status" },
            "402": { description: "x402 Base USDC payment required after free daily quota" },
          },
        },
        post: {
          operationId: "dnsCheckPost",
          summary: "Live Cloudflare DNS-over-HTTPS record lookup (JSON body)",
          requestBody: {
            required: true,
            content: { "application/json": { schema: TOOL_CATALOG.dns_check.inputSchema } },
          },
          responses: { "200": { description: "DNS record summary" }, "402": { description: "Payment required" } },
        },
      },
      "/v1/dmarc": {
        get: {
          operationId: "dmarcAuditGet",
          summary: "SPF, DMARC, MX, DKIM, MTA-STS, and BIMI deliverability audit ($0.05 USDC)",
          "x-x402": { priceUsd: "0.05", atomicUsdc: "50000", network: cfg.X402_NETWORK, asset: cfg.X402_USDC_CONTRACT },
          parameters: [{ name: "domain", in: "query", required: true, schema: { type: "string", example: "stripe.com" } }],
          responses: {
            "200": { description: "0-100 email deliverability audit and remediation records" },
            "402": { description: "x402 Base USDC payment required" },
          },
        },
        post: {
          operationId: "dmarcAuditPost",
          summary: "Email deliverability & DMARC stack audit (JSON body)",
          requestBody: {
            required: true,
            content: { "application/json": { schema: TOOL_CATALOG.dmarc_audit.inputSchema } },
          },
          responses: { "200": { description: "DMARC stack audit" }, "402": { description: "Payment required" } },
        },
      },
      "/v1/aeo": {
        get: {
          operationId: "aeoAuditGet",
          summary: "AI-search crawler, llms.txt, sitemap, and Schema.org AEO audit ($0.08 USDC)",
          "x-x402": { priceUsd: "0.08", atomicUsdc: "80000", network: cfg.X402_NETWORK, asset: cfg.X402_USDC_CONTRACT },
          parameters: [{ name: "domain", in: "query", required: true, schema: { type: "string", example: "cloudflare.com" } }],
          responses: {
            "200": { description: "0-100 AEO citation readiness report" },
            "402": { description: "x402 Base USDC payment required" },
          },
        },
        post: {
          operationId: "aeoAuditPost",
          summary: "AI-search & AEO audit (JSON body)",
          requestBody: {
            required: true,
            content: { "application/json": { schema: TOOL_CATALOG.aeo_audit.inputSchema } },
          },
          responses: { "200": { description: "AEO audit report" }, "402": { description: "Payment required" } },
        },
      },
      "/v1/sec-form-d": {
        get: {
          operationId: "secFormDSearchGet",
          summary: "Search live public SEC EDGAR Form D private placement filings ($0.10 USDC)",
          "x-x402": { priceUsd: "0.10", atomicUsdc: "100000", network: cfg.X402_NETWORK, asset: cfg.X402_USDC_CONTRACT },
          parameters: [
            { name: "q", in: "query", required: false, schema: { type: "string", default: "software" } },
            { name: "days", in: "query", required: false, schema: { type: "integer", default: 180 } },
            { name: "state", in: "query", required: false, schema: { type: "string", example: "CA" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 10 } },
          ],
          responses: {
            "200": { description: "Normalized SEC Form D filings sorted newest-first" },
            "402": { description: "x402 Base USDC payment required" },
          },
        },
        post: {
          operationId: "secFormDSearchPost",
          summary: "Search live SEC EDGAR Form D filings (JSON body)",
          requestBody: {
            required: false,
            content: { "application/json": { schema: TOOL_CATALOG.sec_form_d_search.inputSchema } },
          },
          responses: { "200": { description: "Normalized SEC Form D filings" }, "402": { description: "Payment required" } },
        },
      },
      "/v1/grants": {
        get: {
          operationId: "grantsGovSearchGet",
          summary: "Search live public Grants.gov federal opportunities ($0.06 USDC)",
          "x-x402": { priceUsd: "0.06", atomicUsdc: "60000", network: cfg.X402_NETWORK, asset: cfg.X402_USDC_CONTRACT },
          parameters: [
            { name: "q", in: "query", required: false, schema: { type: "string", default: "artificial intelligence" } },
            { name: "status", in: "query", required: false, schema: { type: "string", enum: ["posted", "forecasted", "closed", "archived"], default: "posted" } },
            { name: "agency", in: "query", required: false, schema: { type: "string", example: "NSF" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 10 } },
          ],
          responses: {
            "200": { description: "Normalized federal grant opportunities" },
            "402": { description: "x402 Base USDC payment required" },
          },
        },
        post: {
          operationId: "grantsGovSearchPost",
          summary: "Search live Grants.gov federal opportunities (JSON body)",
          requestBody: {
            required: false,
            content: { "application/json": { schema: TOOL_CATALOG.grants_gov_search.inputSchema } },
          },
          responses: { "200": { description: "Normalized federal grant opportunities" }, "402": { description: "Payment required" } },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpJsonRpc",
          summary: "Stateless Streamable-HTTP MCP endpoint (JSON-RPC 2.0: initialize, tools/list, tools/call, resources/list)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["jsonrpc", "method"],
                  properties: {
                    jsonrpc: { type: "string", enum: ["2.0"] },
                    id: { oneOf: [{ type: "string" }, { type: "integer" }] },
                    method: { type: "string", example: "tools/list" },
                    params: { type: "object" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "JSON-RPC 2.0 MCP response" },
            "402": { description: "x402 Base USDC payment required for metered tools/call" },
          },
        },
      },
    },
  };
}

export function buildWellKnownMcp(origin, cfg) {
  return {
    schemaVersion: "2025-03-26",
    name: "agentrail-mcp",
    displayName: "AgentRail Live Compliance & Signals MCP",
    version: cfg.SERVICE_VERSION,
    description:
      "Stateless remote MCP server and REST micro-API suite for live DNS-over-HTTPS, DMARC/SPF/DKIM deliverability, AEO/llms.txt auditing, SEC EDGAR Form D private placements, and Grants.gov opportunities.",
    homepage: cfg.STOREFRONT_URL,
    repository: cfg.GITHUB_URL,
    transport: {
      type: "streamable-http",
      endpoint: `${origin}/mcp`,
      openapi: `${origin}/openapi.json`,
      llmsTxt: `${origin}/llms.txt`,
    },
    authentication: {
      freeTier: {
        callsPerUtcDayPerIp: cfg.FREE_DAILY_LIMIT,
        header: null,
      },
      x402: {
        scheme: "exact",
        network: cfg.X402_NETWORK,
        networkAlias: cfg.X402_NETWORK_ALIAS,
        asset: cfg.X402_USDC_CONTRACT,
        payTo: cfg.X402_PAY_TO,
        headers: ["PAYMENT-SIGNATURE", "X-PAYMENT"],
      },
      fiatApiKey: {
        headers: ["X-API-Key", "Authorization", "X-RapidAPI-Proxy-Secret", "X-Zyla-API-Key"],
        plans: SUBSCRIPTION_PLANS.filter((p) => p.priceUsdMonthly > 0),
      },
    },
    tools: Object.values(TOOL_CATALOG).map((t) => ({
      name: t.name,
      restPath: t.path,
      priceUsd: `$${t.priceUsd}`,
      atomicUsdc: t.atomicUsdc,
      description: t.description,
    })),
    disclosure: NON_GOV_DISCLOSURE,
  };
}

export function buildLlmsTxt(origin, cfg) {
  return [
    "# AgentRail Remote MCP + x402 Base USDC Micro-API Suite",
    "",
    `> Live edge gateway: ${origin}`,
    `> Developer storefront: ${cfg.STOREFRONT_URL}`,
    `> Open-core repository: ${cfg.GITHUB_URL}`,
    "",
    "## Capabilities",
    "- Stateless Streamable-HTTP MCP server (`POST /mcp`, JSON-RPC 2.0: `initialize`, `tools/list`, `tools/call`, `resources/list`, `resources/read`).",
    "- REST v1 endpoints with OpenAPI 3.1.0 schema at `/openapi.json` and MCP discovery at `/.well-known/mcp.json`.",
    `- Free keyless tier: ${cfg.FREE_DAILY_LIMIT} metered calls per UTC day per client IP.`,
    `- x402 Pay-Per-Call: HTTP 402 Payment Required with Base Mainnet (${cfg.X402_NETWORK}) USDC (${cfg.X402_USDC_CONTRACT}) settled to ${cfg.X402_PAY_TO}.`,
    "- Fiat subscription keys: Starter ($29/mo, 5,000 calls) and Growth ($99/mo, 30,000 calls) via MCPize, RapidAPI, or Zyla API Hub (`X-API-Key`).",
    "",
    "## Endpoints & Per-Call x402 Pricing",
    ...Object.values(TOOL_CATALOG).map(
      (t) => `- ${t.path} (MCP tool \`${t.name}\`): $${t.priceUsd} USDC (${t.atomicUsdc} atomic units) — ${t.description}`,
    ),
    "",
    "## Free Discovery Endpoints",
    "- GET /v1/health",
    "- GET /openapi.json",
    "- GET /.well-known/mcp.json",
    "- GET /llms.txt",
    "",
    "## Quick MCP Probe",
    `curl -sS -X POST ${origin}/mcp -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
    "",
    "## Disclosure (16 CFR 461.2)",
    NON_GOV_DISCLOSURE,
    "",
  ].join("\n");
}

function mcpResult(id, result, extraHeaders = {}) {
  return jsonResponse({ jsonrpc: "2.0", id: id ?? null, result }, 200, extraHeaders);
}

function mcpError(id, code, message, data = undefined, httpStatus = 200, extraHeaders = {}) {
  const errObj = { code, message };
  if (data !== undefined) errObj.data = data;
  return jsonResponse({ jsonrpc: "2.0", id: id ?? null, error: errObj }, httpStatus, extraHeaders);
}

async function handleMcpRequest(request, origin, cfg, env, fetchImpl) {
  if (request.method === "GET") {
    return jsonResponse(buildWellKnownMcp(origin, cfg), 200);
  }
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "method_not_allowed", allowed: ["GET", "POST", "OPTIONS"] }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return mcpError(null, -32700, "Parse error: request body must be valid JSON-RPC 2.0", undefined, 400);
  }

  if (!body || typeof body !== "object" || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return mcpError(body?.id ?? null, -32600, "Invalid Request: expected jsonrpc '2.0' and string method", undefined, 400);
  }

  const { id, method, params = {} } = body;

  if (method === "notifications/initialized") {
    return new Response(null, { status: 202, headers: corsHeaders() });
  }

  if (method === "ping") {
    return mcpResult(id, { ok: true, utc: new Date().toISOString() });
  }

  if (method === "initialize") {
    return mcpResult(id, {
      protocolVersion: "2025-03-26",
      capabilities: {
        tools: { listChanged: false },
        resources: { listChanged: false },
      },
      serverInfo: {
        name: "agentrail-mcp",
        version: cfg.SERVICE_VERSION,
      },
      instructions:
        "AgentRail provides 5 live read-only data tools (dns_check, dmarc_audit, aeo_audit, sec_form_d_search, grants_gov_search). 10 free keyless calls/UTC day/IP; thereafter settle per call via x402 Base USDC or pass X-API-Key.",
    });
  }

  if (method === "tools/list") {
    const tools = Object.values(TOOL_CATALOG).map((t) => ({
      name: t.name,
      title: t.title,
      description: t.description,
      inputSchema: t.inputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
      _meta: {
        "x402/priceUsd": `$${t.priceUsd}`,
        "x402/atomicUsdc": t.atomicUsdc,
        "x402/network": cfg.X402_NETWORK,
        "x402/asset": cfg.X402_USDC_CONTRACT,
        "x402/payTo": cfg.X402_PAY_TO,
      },
    }));
    return mcpResult(id, { tools });
  }

  if (method === "resources/list") {
    return mcpResult(id, {
      resources: [
        {
          uri: "agentrail://openapi",
          name: "AgentRail OpenAPI 3.1 Specification",
          mimeType: "application/json",
        },
        {
          uri: "agentrail://pricing",
          name: "AgentRail x402 Base USDC and Fiat Subscription Pricing",
          mimeType: "application/json",
        },
        {
          uri: "agentrail://llms",
          name: "AgentRail llms.txt Guide",
          mimeType: "text/plain",
        },
      ],
    });
  }

  if (method === "resources/read") {
    const uri = String(params?.uri || "");
    if (uri === "agentrail://openapi") {
      return mcpResult(id, {
        contents: [{ uri, mimeType: "application/json", text: JSON.stringify(buildOpenApiSpec(origin, cfg), null, 2) }],
      });
    }
    if (uri === "agentrail://pricing") {
      return mcpResult(id, {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                freeDailyLimit: cfg.FREE_DAILY_LIMIT,
                x402: {
                  network: cfg.X402_NETWORK,
                  asset: cfg.X402_USDC_CONTRACT,
                  payTo: cfg.X402_PAY_TO,
                },
                perCallTools: Object.values(TOOL_CATALOG).map((t) => ({
                  tool: t.name,
                  path: t.path,
                  priceUsd: `$${t.priceUsd}`,
                  atomicUsdc: t.atomicUsdc,
                })),
                plans: SUBSCRIPTION_PLANS,
              },
              null,
              2,
            ),
          },
        ],
      });
    }
    if (uri === "agentrail://llms") {
      return mcpResult(id, {
        contents: [{ uri, mimeType: "text/plain", text: buildLlmsTxt(origin, cfg) }],
      });
    }
    return mcpError(id, -32002, `Resource not found: ${uri}`);
  }

  if (method === "tools/call") {
    const toolName = String(params?.name || "");
    const tool = TOOL_CATALOG[toolName];
    if (!tool) {
      return mcpError(id, -32602, `Unknown tool: ${toolName}`, { availableTools: Object.keys(TOOL_CATALOG) });
    }
    const toolArgs = params?.arguments && typeof params.arguments === "object" ? params.arguments : {};

    const auth = await authorizeMeteredCall(request, tool, cfg, env, fetchImpl);
    if (!auth.ok) {
      if (auth.x402Challenge) {
        return mcpError(
          id,
          -32042,
          auth.x402Challenge.payload.message,
          auth.x402Challenge.payload,
          402,
          {
            "PAYMENT-REQUIRED": auth.x402Challenge.paymentRequiredHeader,
            "X-AgentRail-Tier": "x402:payment_required",
            "X-AgentRail-Cost-USDC": tool.priceUsd,
          },
        );
      }
      return auth.response;
    }

    const result = await executeTool(toolName, toolArgs, cfg, fetchImpl);
    if (!result.ok) {
      return mcpResult(
        id,
        {
          isError: true,
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        },
        auth.headers,
      );
    }

    return mcpResult(
      id,
      {
        isError: false,
        content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
        structuredContent: result.data,
      },
      auth.headers,
    );
  }

  return mcpError(id, -32601, `Method not found: ${method}`);
}

async function extractRestArgs(request) {
  const url = new URL(request.url);
  const args = {};
  for (const [k, v] of url.searchParams.entries()) {
    args[k] = v;
  }
  if (request.method === "POST") {
    try {
      const body = await request.json();
      if (body && typeof body === "object") {
        Object.assign(args, body);
      }
    } catch {
      return { ok: false, error: "Request body must be valid JSON." };
    }
  }
  return { ok: true, args };
}

export async function handleRequest(request, env = {}, _ctx = null, fetchImpl = fetch) {
  const cfg = getConfig(env);
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const origin = `${url.protocol}//${url.host}`;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders({ "Access-Control-Max-Age": "86400" }) });
  }

  // Root & free discovery endpoints
  if (path === "/" || path === "/v1/health") {
    return jsonResponse({
      status: "ok",
      service: cfg.SERVICE_NAME,
      version: cfg.SERVICE_VERSION,
      protocol: "MCP Streamable-HTTP (2025-03-26) + REST v1 + x402 Base USDC",
      freeDailyLimitPerIp: cfg.FREE_DAILY_LIMIT,
      x402: {
        scheme: "exact",
        network: cfg.X402_NETWORK,
        networkAlias: cfg.X402_NETWORK_ALIAS,
        asset: cfg.X402_USDC_CONTRACT,
        payTo: cfg.X402_PAY_TO,
      },
      endpoints: {
        mcp: `${origin}/mcp`,
        openapi: `${origin}/openapi.json`,
        mcpDiscovery: `${origin}/.well-known/mcp.json`,
        llmsTxt: `${origin}/llms.txt`,
        rest: Object.values(TOOL_CATALOG).map((t) => ({
          tool: t.name,
          url: `${origin}${t.path}`,
          priceUsd: `$${t.priceUsd}`,
        })),
      },
      plans: SUBSCRIPTION_PLANS,
      storefront: cfg.STOREFRONT_URL,
      repository: cfg.GITHUB_URL,
      disclosure: NON_GOV_DISCLOSURE,
      utc: new Date().toISOString(),
    });
  }

  if (path === "/openapi.json") {
    return jsonResponse(buildOpenApiSpec(origin, cfg), 200, { "Cache-Control": "public, max-age=300" });
  }

  if (path === "/.well-known/mcp.json") {
    return jsonResponse(buildWellKnownMcp(origin, cfg), 200, { "Cache-Control": "public, max-age=300" });
  }

  if (path === "/llms.txt") {
    return textResponse(buildLlmsTxt(origin, cfg), 200, "text/plain; charset=utf-8", {
      "Cache-Control": "public, max-age=300",
    });
  }

  if (path === "/mcp") {
    return handleMcpRequest(request, origin, cfg, env, fetchImpl);
  }

  // Metered REST v1 endpoints
  const restRouteMap = {
    "/v1/dns-check": TOOL_CATALOG.dns_check,
    "/v1/dmarc": TOOL_CATALOG.dmarc_audit,
    "/v1/aeo": TOOL_CATALOG.aeo_audit,
    "/v1/sec-form-d": TOOL_CATALOG.sec_form_d_search,
    "/v1/grants": TOOL_CATALOG.grants_gov_search,
  };

  const matchedTool = restRouteMap[path];
  if (matchedTool) {
    if (request.method !== "GET" && request.method !== "POST") {
      return jsonResponse({ ok: false, error: "method_not_allowed", allowed: ["GET", "POST", "OPTIONS"] }, 405);
    }
    const parsed = await extractRestArgs(request);
    if (!parsed.ok) {
      return jsonResponse({ ok: false, error: "invalid_json", message: parsed.error }, 400);
    }

    const auth = await authorizeMeteredCall(request, matchedTool, cfg, env, fetchImpl);
    if (!auth.ok) {
      return auth.response;
    }

    const result = await executeTool(matchedTool.name, parsed.args, cfg, fetchImpl);
    if (!result.ok) {
      return jsonResponse(
        { ok: false, error: result.error, message: result.message },
        result.status || 400,
        auth.headers,
      );
    }
    return jsonResponse(result.data, 200, auth.headers);
  }

  return jsonResponse(
    {
      ok: false,
      error: "not_found",
      message: `No route matched ${path}. Visit /v1/health, /openapi.json, /.well-known/mcp.json, or POST /mcp.`,
    },
    404,
  );
}

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx, fetch);
  },
};
