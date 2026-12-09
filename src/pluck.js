// Pluck client: free live calls + x402 payment challenge, no dependencies.
// Node 18+ (uses the built-in fetch). No API key needed for the free calls.
// Paid x402 endpoints return HTTP 402 unless you pay with Base USDC (x402 v2),
// Tempo OUSD/USDC.e (MPP), or pass a Pluck Pro x-pluck-key header.

export const PLUCK_BASE = "https://plucklive.com";
export const MCP_URL = `${PLUCK_BASE}/api/mcp`;

// The free hook scorer only answers when the request looks like a browser.
// Without a browser User-Agent the POST hangs and never responds, so we
// always send one. This is a plain HTTP header, not a login or a secret.
const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

async function fetchJson(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const text = await res.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      body = { raw: text };
    }
    return { status: res.status, body };
  } finally {
    clearTimeout(timer);
  }
}

// Free: score a 3-second TikTok Shop opening hook with Google Jev.
// Returns { score (0-3), verdict, probabilities, engine, latencyMs }.
export async function scoreHook(hook, product) {
  const { status, body } = await fetchJson(`${PLUCK_BASE}/api/tools/score-hook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": BROWSER_UA },
    body: JSON.stringify({ hook, product }),
  });
  if (status !== 200) {
    throw new Error(`score-hook failed with HTTP ${status}: ${JSON.stringify(body)}`);
  }
  return body;
}

// Free: MCP Streamable HTTP handshake. Returns the initialize result.
export async function mcpInitialize() {
  const { status, body } = await fetchJson(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "pluck-mcp-x402-starter", version: "1.0.0" },
      },
    }),
  });
  if (status !== 200) {
    throw new Error(`MCP initialize failed with HTTP ${status}`);
  }
  return body.result ?? body;
}

// Free: list the tools the official Pluck MCP server exposes.
export async function mcpListTools() {
  const { status, body } = await fetchJson(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
  });
  if (status !== 200) {
    throw new Error(`MCP tools/list failed with HTTP ${status}`);
  }
  return (body.result?.tools ?? []).map((t) => t.name);
}

// Free: A2A agent card for the Pluck agent.
export async function getAgentCard() {
  const { status, body } = await fetchJson(`${PLUCK_BASE}/.well-known/agent-card.json`);
  if (status !== 200) {
    throw new Error(`agent-card failed with HTTP ${status}`);
  }
  return body;
}

// Free discovery manifest for the x402 payment rails.
export async function getX402Manifest() {
  const { status, body } = await fetchJson(`${PLUCK_BASE}/.well-known/x402.json`);
  if (status !== 200) {
    throw new Error(`x402 manifest failed with HTTP ${status}`);
  }
  return body;
}

// Live x402 challenge, no payment: call a paid endpoint without a key and
// capture the HTTP 402 response. This shows the price, the pay-to address
// and the accepted rails without spending anything.
export async function x402Challenge(path) {
  const { status, body } = await fetchJson(`${PLUCK_BASE}${path}`);
  return { status, body };
}

// Optional paid call. Only runs when PLUCK_API_KEY is set in the environment.
// The key is a $5 one-time Pluck Pro key from https://plucklive.com/agents.
// Without it, this function returns { skipped: true } and spends nothing.
export async function paidCall(path, apiKey = process.env.PLUCK_API_KEY) {
  if (!apiKey) return { skipped: true, reason: "PLUCK_API_KEY not set, no payment attempted" };
  const { status, body } = await fetchJson(`${PLUCK_BASE}${path}`, {
    headers: { "x-pluck-key": apiKey },
  });
  return { status, body };
}
