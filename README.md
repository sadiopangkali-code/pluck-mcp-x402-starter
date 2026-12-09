# Pluck MCP + x402 Starter

A clean, working starter template for building an AI agent on [Pluck](https://plucklive.com): the official Pluck MCP server plus the pay-per-call x402 ecommerce and TikTok Shop APIs on Base USDC and Tempo MPP. No dependencies, Node 18+ only.

Built as an open-source example for a Pluck Taskmarket bounty.

## What Pluck is

[Pluck](https://plucklive.com) turns any Shopify or ecommerce URL into a grounded AI shopping host, scores 3-second TikTok Shop hooks, and audits stores for SEO/GEO readiness. Its [agent hub](https://plucklive.com/agents) documents 16 pay-per-call endpoints ($0.002-$0.05 each), a Streamable HTTP MCP server, and an A2A agent card. No API keys or subscriptions are required: you pay per call in USDC on Base (`eip155:8453`) via x402 v2, OUSD/USDC.e on Tempo via MPP, or pass a Pluck Pro `x-pluck-key`.

## Quick start

```bash
git clone <this-repo>
cd pluck-mcp-x402-starter
npm run demo
```

No install step is needed: the project has zero dependencies and runs on the Node 18+ built-in `fetch`.

## Connect the MCP server

One-line install in Claude Code:

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Or paste this into Claude Desktop, Cursor, or Codex (`mcp.json` in this repo has the same entry):

```json
{
  "mcpServers": {
    "pluck": {
      "url": "https://plucklive.com/api/mcp"
    }
  }
}
```

The official registry entry is `com.plucklive/pluck`. The server exposes 16 tools, including `extract_url_markdown`, `extract_shopify_product`, `audit_seo_geo_meta`, `score_tiktok_hook`, `check_tiktok_compliance`, and `generate_tiktok_script`.

## Live demo

`npm run demo` runs `examples/run-live.js`, which calls Pluck live and writes `examples/live-output.json`. It spends no money: the free hook scorer and the MCP handshake need no payment, and the paid x402 endpoints are only probed for their HTTP 402 challenge.

Real output captured 2026-12-09 from https://plucklive.com:

```json
{
  "hook": "Stop buying bitter matcha, this one tastes like dessert",
  "product": "Ceremonial matcha",
  "result": {
    "score": 1.96,
    "verdict": "strong",
    "probabilities": { "0": 0.042, "1": 0.212, "2": 0.492, "3": 0.253 },
    "engine": "gemini-decision-1",
    "latencyMs": 374
  }
}
```

```json
{
  "hook": "I tried this serum for 7 days and my skin has never looked like this",
  "product": "Vitamin C serum",
  "result": { "score": 1.4, "verdict": "average", "engine": "gemini-decision-1", "latencyMs": 152 }
}
```

MCP handshake, same run:

```json
{ "protocolVersion": "2025-03-26", "serverInfo": { "name": "pluck-mcp", "version": "1.2.0" } }
```

The x402 call without payment returns HTTP 402 with the price and payment details in the body, for example `GET /api/x402/domain-intel?domain=plucklive.com` asks for $0.002 Base USDC. The full challenge JSON is in `examples/live-output.json`.

## Paid calls (optional)

To get real data from the paid endpoints, set a Pluck Pro key and rerun the demo:

```bash
export PLUCK_API_KEY=<your $5 one-time key from https://plucklive.com/agents>
npm run demo
```

Without the key, the paid call is skipped and nothing is spent. The key is never committed: `.gitignore` excludes `.env`, and the key is only read from the environment.

## Project structure

```text
pluck-mcp-x402-starter/
  src/pluck.js            # tiny client: free calls, MCP handshake, x402 challenge, optional paid call
  examples/run-live.js    # live demo, writes examples/live-output.json
  examples/live-output.json  # real responses captured 2026-12-09 from plucklive.com
  mcp.json                # copy-paste MCP server config
  README.md
  LICENSE                 # MIT
```

## Notes

- The free hook scorer at `POST /api/tools/score-hook` only answers requests that carry a browser `User-Agent`; without one the connection hangs. `src/pluck.js` sets one by default.
- Hook scores are deterministic for the same input: the two hooks above scored 1.96 and 1.4 across repeated live runs, only `latencyMs` varied.
- Paid endpoint prices are from the official docs at https://plucklive.com/agents and https://plucklive.com/openapi.json: url-markdown $0.002, domain-intel $0.002, shopify-extract $0.005, seo-meta-audit $0.005, score-hook $0.01, tiktok-script $0.02, competitor-audit $0.03, product-pack $0.05.

## Links

- Pluck: https://plucklive.com
- Agents and x402 hub: https://plucklive.com/agents
- OpenAPI spec: https://plucklive.com/openapi.json
- A2A agent card: https://plucklive.com/.well-known/agent-card.json

## License

MIT. See [LICENSE](LICENSE).
