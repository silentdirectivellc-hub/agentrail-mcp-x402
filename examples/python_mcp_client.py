#!/usr/bin/env python3
"""AgentRail MCP + REST v1 Python Client Example (stdlib only)."""

import json
import os
import urllib.error
import urllib.request

BASE = os.environ.get("AGENTRAIL_BASE_URL", "https://bm6-agentrail-api.silentdirectivellc.workers.dev").rstrip("/")
API_KEY = os.environ.get("AGENTRAIL_API_KEY", "")


def post_mcp(method: str, params: dict | None = None, req_id: int = 1) -> dict:
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "AgentRail-Python-Client/1.0",
    }
    if API_KEY:
        headers["X-API-Key"] = API_KEY
    body = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params or {}}).encode("utf-8")
    req = urllib.request.Request(f"{BASE}/mcp", data=body, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_rest(path: str) -> tuple[int, dict, dict]:
    headers = {"Accept": "application/json", "User-Agent": "AgentRail-Python-Client/1.0"}
    if API_KEY:
        headers["X-API-Key"] = API_KEY
    req = urllib.request.Request(f"{BASE}{path}", headers=headers, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, dict(resp.headers.items()), json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        return exc.code, dict(exc.headers.items()), json.loads(exc.read().decode("utf-8"))


if __name__ == "__main__":
    tools = post_mcp("tools/list")
    print("MCP tools:", [t["name"] for t in tools["result"]["tools"]])

    status, headers, payload = get_rest("/v1/grants?q=cybersecurity&limit=3")
    print(f"REST /v1/grants -> HTTP {status}, matched={payload.get('totalMatched')}")

    q_status, q_headers, q_body = get_rest("/v1/dmarc?domain=stripe.com&x402_quote=1")
    print(f"x402 quote probe -> HTTP {q_status}, asset={q_body['accepts'][0]['asset']}, amount={q_body['accepts'][0]['maxAmountRequired']}")
