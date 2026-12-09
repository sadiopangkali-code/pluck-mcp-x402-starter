// Live demo: runs the free Pluck calls and writes examples/live-output.json.
// Usage: npm run demo   (or: node examples/run-live.js)
// Nothing here spends money. Paid x402 endpoints are only probed for their
// 402 challenge, and the optional paid call runs only with PLUCK_API_KEY set.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  scoreHook,
  mcpInitialize,
  mcpListTools,
  getAgentCard,
  getX402Manifest,
  x402Challenge,
  paidCall,
} from "../src/pluck.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "examples", "live-output.json");

const HOOKS = [
  { hook: "Stop buying bitter matcha, this one tastes like dessert", product: "Ceremonial matcha" },
  { hook: "I tried this serum for 7 days and my skin has never looked like this", product: "Vitamin C serum" },
];

const output = {
  generatedAt: new Date().toISOString(),
  source: "https://plucklive.com",
  note: "Every entry below is a real response captured live from plucklive.com by this script. Paid x402 endpoints return HTTP 402 without payment; no money was spent.",
  freeHookScores: [],
  mcp: {},
  agentCard: {},
  x402: {},
  paidCall: {},
};

// Pluck's edge sometimes drops a connection mid-response. Retry once before
// giving up, and record a failure instead of crashing the whole demo.
async function attempt(label, fn) {
  for (let i = 1; i <= 2; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === 2) {
        console.error(`${label} failed after 2 attempts: ${err.message}`);
        return { error: `${label} failed: ${err.message}` };
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

for (const h of HOOKS) {
  const result = await attempt("score-hook", () => scoreHook(h.hook, h.product));
  output.freeHookScores.push({ ...h, result });
  if (!result.error) console.log(`hook: "${h.hook}" -> score ${result.score} (${result.verdict})`);
}

output.mcp.initialize = await attempt("MCP initialize", mcpInitialize);
output.mcp.tools = await attempt("MCP tools/list", mcpListTools);
if (!output.mcp.initialize.error && !output.mcp.tools.error) {
  console.log(`MCP server: ${output.mcp.initialize.serverInfo.name} v${output.mcp.initialize.serverInfo.version}, ${output.mcp.tools.length} tools`);
}

const card = await attempt("agent-card", getAgentCard);
if (!card.error) {
  output.agentCard = { name: card.name, version: card.version, url: card.url, paymentRails: card.paymentRails };
  console.log(`Agent card: ${card.name} (${card.version})`);
} else {
  output.agentCard = card;
}

const manifest = await attempt("x402 manifest", getX402Manifest);
if (!manifest.error) {
  output.x402.manifest = {
    x402Version: manifest.x402Version,
    provider: manifest.provider,
    network: manifest.network,
    asset: manifest.asset,
    payTo: manifest.payTo,
    facilitator: manifest.facilitator,
    paymentProtocols: manifest.paymentProtocols,
  };
} else {
  output.x402.manifest = manifest;
}

output.x402.domainIntelChallenge = await attempt("x402 challenge", () =>
  x402Challenge("/api/x402/domain-intel?domain=plucklive.com")
);
if (!output.x402.domainIntelChallenge.error) {
  console.log(`x402 domain-intel challenge: HTTP ${output.x402.domainIntelChallenge.status}`);
}

output.paidCall = await attempt("paid call", () =>
  paidCall("/api/x402/shopify-extract?url=https://plucklive.com/for/skincare")
);
console.log(`paid call: ${output.paidCall.skipped ? "skipped (no PLUCK_API_KEY)" : "HTTP " + output.paidCall.status}`);

writeFileSync(outPath, JSON.stringify(output, null, 2) + "\n", "utf8");
console.log(`Wrote ${outPath}`);
