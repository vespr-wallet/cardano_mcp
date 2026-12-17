# Cardano MCP

MCP (Model Context Protocol) server that lets AI assistants query Cardano wallet balances, token prices, staking info, and more — powered by the [VESPR API](https://vespr.xyz).

## Client Compatibility

There are two ways to connect to this MCP server, depending on which AI client you use:

| Client | Transport | How to connect |
|--------|-----------|----------------|
| **Claude Code** | Streamable HTTP | Use the hosted URL or a local HTTP server |
| **Claude Desktop** | stdio (subprocess) | Use `npx` or a local `node` command |
| Other MCP clients | Check client docs | HTTP if supported, otherwise stdio |

> **Why two transports?** Claude Desktop only supports stdio-based MCP servers (subprocess with stdin/stdout). Claude Code and newer MCP clients support the [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports) spec, which allows connecting to a remote server over HTTPS with no local installation needed.

---

## Option 1: Hosted MCP — no installation required

The easiest way to get started. No API key needed, no software to install.

**Supported clients:** Claude Code, any Streamable HTTP MCP client

### Claude Code

Add this to your project's `.mcp.json`:

```json
{
  "mcpServers": {
    "cardano": {
      "type": "http",
      "url": "https://mcp.vespr.xyz"
    }
  }
}
```

Or add it globally via the CLI:

```bash
claude mcp add --transport http cardano https://mcp.vespr.xyz
```

That's it — no API key required when using the hosted server.

---

## Option 2: NPX — works with Claude Desktop

Run the server as a local subprocess using `npx`. Requires Node.js 26.15.0 or later and a VESPR API key.

### Get a VESPR API Key

Contact [VESPR](https://vespr.xyz) to obtain an API key.

### Claude Desktop

Add this to your Claude Desktop config file:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "cardano": {
      "command": "npx",
      "args": ["-y", "github:vespr-wallet/cardano_mcp"],
      "env": {
        "VESPR_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

Restart Claude Desktop after saving the config.

---

## Option 3: Self-hosted

Run your own instance — useful if you want to customize the server or use it in a private environment.

### Docker (recommended)

```bash
git clone https://github.com/vespr-wallet/cardano_mcp.git
cd cardano_mcp
VESPR_API_KEY=your-api-key docker compose up
```

The server starts on `http://localhost:3000`. `GET /version` returns the running build's commit (`{"commit":"<sha>"}`, or `"unknown"` for an image built without `.git`). Connect via Streamable HTTP:

```json
{
  "mcpServers": {
    "cardano": {
      "type": "http",
      "url": "http://localhost:3000",
      "headers": {
        "x-api-key": "${VESPR_API_KEY}"
      }
    }
  }
}
```

Or via stdio for Claude Desktop:

```json
{
  "mcpServers": {
    "cardano": {
      "command": "node",
      "args": ["/absolute/path/to/cardano_mcp/dist/index.js"],
      "env": {
        "VESPR_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### From source

Requires Node.js 26.15.0 or later.

```bash
git clone https://github.com/vespr-wallet/cardano_mcp.git
cd cardano_mcp
npm install
npm run build
VESPR_API_KEY=your-key node dist/index.js
```

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VESPR_API_KEY` | Yes (self-hosted/npx) | — | Your VESPR API key. Not required when using `mcp.vespr.xyz`. |
| `SERVER_MODE` | No | `stdio` | Transport mode: `stdio`, `http`, or `both` |
| `HTTP_PORT` | No | `3000` | HTTP server port |
| `HTTP_HOST` | No | `0.0.0.0` | HTTP server host |
| `VESPR_API_URL` | No | `https://api.vespr.xyz` | VESPR API base URL |
| `REQUEST_TIMEOUT_MS` | No | `30000` | Request timeout in milliseconds |
| `MAX_RETRIES` | No | `3` | Maximum retry attempts |
| `RETRY_BASE_DELAY_MS` | No | `1000` | Base delay for exponential backoff |
| `RATE_LIMIT_PER_MINUTE` | No | `10` | Max requests per minute per IP (HTTP mode) |
| `RATE_LIMIT_PER_DAY` | No | `250` | Max requests per day per IP (HTTP mode) |

### Hosted deployment env (maintainers)

The hosted server's values live in the sops-encrypted `env/prod.env` (recipients in `.sops.yaml`; only values are encrypted). The Docker image ships `env/` and a pinned `sops`. When `DECRYPT_ENV_FILE` is set, startup decrypts that file and fills in only variables that aren't already set, so plain platform vars still win. Without it (npx, Docker self-hosting, local runs) nothing is decrypted and `sops` never runs.

- **DigitalOcean App Platform** sets two app vars: `SOPS_AGE_KEY` (the private key of the "DigitalOcean deploy" recipient, encrypted) and `DECRYPT_ENV_FILE=env/prod.env`.
- **Edit values:** `sops edit env/prod.env` with your age key in `~/.config/sops/age/keys.txt`, then commit the file.
- **Temporary:** each startup logs `env-dup-check <KEY> <match|differs|only-in-sops|only-in-plain>` per sops key to stderr (never values), so duplicate plain DigitalOcean vars can be deleted safely.

---

## What you can ask

Once connected, ask your AI assistant questions like:

- "What's the balance of addr1qy8ac7qqy0vtulyl7wntmsxc6wex80gvcyjy33qffrhm7sh927ysx5sftuw0dlft05dz3c7revpf7jx0xnlcjz3g69mq4afdhv in USD?"
- "Show me the transaction history for this wallet"
- "Has transaction 317e3f... made it on-chain yet? How many confirmations does it have?"
- "Does this wallet have open swap orders? Which DEX are they on?"
- "How much SNEK would I get for 100 ADA, and which DEXes would the swap go through?"
- "How are this wallet's ADA and tokens split across UTxOs? Does it have a pure-ADA UTxO for collateral?"
- "What's the price and market cap of SNEK token?"
- "Show me the VESPR token price chart for the last week"
- "What tokens are trending right now?"
- "Is this wallet staking? What pool is it in and how much has it earned?"
- "What wallet address does $vespr resolve to?"
- "What are the best performing stake pools?"
- "What currencies are supported?"

---

## Available Tools

| Tool | Description |
|------|-------------|
| `get_wallet_balance` | Wallet balance — ADA, tokens, and portfolio value in any currency |
| `get_wallet_utxos` | Wallet UTxOs — ADA and tokens per output, pure-ADA and collateral UTxOs |
| `get_transaction_history` | Transaction history with amounts and directions |
| `get_transaction_status` | Whether transactions are on-chain, with block, slot, and confirmations |
| `get_swap_orders` | DEX swap orders — tokens, amounts, status, and the DEX of each split |
| `get_swap_quote` | Swap quote — expected amount out, price impact, fees, and DEX split (quote only) |
| `get_token_info` | Token price, market cap, and supply |
| `get_token_chart` | OHLCV candlestick price data for any time period |
| `get_trending_tokens` | Trending tokens by volume, buys, or sells |
| `get_staking_info` | Staking status, pool info, and rewards |
| `resolve_ada_handle` | Resolve a $handle to a wallet address |
| `get_asset_metadata` | On-chain CIP-25/CIP-68 metadata for any asset |
| `get_asset_summary` | Batch lookup for multiple assets |
| `get_pool_info` | Stake pool metrics and performance |
| `get_supported_currencies` | List of supported fiat and crypto currencies |

### Tool parameters

<details>
<summary>get_wallet_balance</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | string | Yes | Cardano wallet address (bech32, addr1...) |
| `currency` | string | No | Currency for values (default: USD) |

</details>

<details>
<summary>get_wallet_utxos</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | string | Yes | Cardano wallet address (bech32, addr1...) |
| `limit` | number | No | UTxOs to return, 1-200 (default: 50) |
| `offset` | number | No | UTxOs to skip, for pagination (default: 0) |

Covers every address of the wallet. UTxOs are sorted by ADA amount, largest first. Summary fields (UTxO count, pure-ADA UTxO count, total ADA, largest pure-ADA UTxO, and the collateral UTxO VESPR would use: a pure-ADA UTxO of exactly 5 ADA) cover the whole wallet, not just the page. Each UTxO lists at most 50 tokens; `token_count` has the full count.

</details>

<details>
<summary>get_transaction_history</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | string | Yes | Cardano wallet address (bech32, addr1...) |
| `to_block` | number | No | Filter transactions up to this block height |

</details>

<details>
<summary>get_transaction_status</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `tx_hashes` | string[] | Yes | Transaction hashes to check, 1-25 (64 hex characters; case doesn't matter) |

For each hash: whether it is on-chain, its block height and slot, and its confirmations (blocks from its block to the tip, inclusive). Also returns the chain tip the answer holds for; a transaction that isn't on-chain is in no block up to that tip.

</details>

<details>
<summary>get_swap_orders</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | string | Yes | Cardano wallet address (bech32, addr1...) |
| `open_only` | boolean | No | Only open orders: pending, partially filled, or being cancelled (default: false) |
| `token_unit` | string | No | Only orders buying or selling this token (policy ID + hex asset name, or `ADA`) |
| `cursor` | string | No | `next_cursor` from a previous call, for the next page |
| `submission_tx_hash` | string | No | Hash of the transaction that placed an order, to look up just that order |

Lists the wallet's DEX swap orders as tracked by DexHunter, the aggregator VESPR swaps through, newest first. Amounts are in display units (decimals applied); fees and deposits are in ADA. Each order lists its splits with the DEX, share, and status of each; a single-DEX order has one split.

</details>

<details>
<summary>get_swap_quote</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `token_in` | string | Yes | Token to sell: policy ID + hex asset name, or `ADA` |
| `token_out` | string | Yes | Token to buy: policy ID + hex asset name, or `ADA` |
| `amount` | string | Yes | Amount of `token_in` to sell, in display units (e.g. `100` for 100 ADA) |
| `currency` | string | No | Currency for token values (default: USD) |

Quotes an exact-in swap through DexHunter, the aggregator VESPR swaps through. Returns the expected and minimum (1% slippage) amount out, price, price impact (percent), batcher and aggregator fees and refundable deposits in ADA, and the DEX split with each DEX's share. Quote only: it never builds or submits a transaction and needs no wallet.

</details>

<details>
<summary>get_token_info</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `unit` | string | Yes | Token unit (policy ID + hex asset name) |
| `currency` | string | No | Currency for price display (default: USD) |

</details>

<details>
<summary>get_token_chart</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `unit` | string | Yes | Token unit (policy ID + hex asset name) |
| `period` | string | No | `1H`, `24H`, `1W`, `1M`, `3M`, `1Y`, `ALL` (default: 24H) |
| `currency` | string | No | Currency for price display (default: ADA) |

</details>

<details>
<summary>get_trending_tokens</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `currency` | string | No | Currency for price display (default: USD) |
| `sort` | string | No | `volume`, `buys`, `sells`, `unique_buyers`, `unique_sellers` |
| `period` | string | No | `1M`, `5M`, `30M`, `1H`, `4H`, `1D` |
| `limit` | number | No | Number of results (default: 10, max: 100) |

</details>

<details>
<summary>get_staking_info</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | string | Yes | Cardano wallet address (bech32, addr1...) |

</details>

<details>
<summary>resolve_ada_handle</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `handle` | string | Yes | ADA handle with or without $ prefix (e.g. `vespr` or `$vespr`) |

</details>

<details>
<summary>get_asset_metadata</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `unit` | string | Yes | Asset unit (policy ID + hex-encoded asset name) |

</details>

<details>
<summary>get_asset_summary</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `units` | string[] | Yes | Array of asset units (max 100 per request) |

</details>

<details>
<summary>get_pool_info</summary>

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pool_id` | string | Yes | Stake pool ID (bech32, pool1...) |

</details>

<details>
<summary>get_supported_currencies</summary>

No parameters.

</details>

---

## Development

```bash
npm install
npm run build        # compile TypeScript
npm test             # run tests
npm run test:coverage  # tests with coverage report
npm run lint         # Type-aware Oxlint, zero warnings allowed
```

### TypeScript 7 follow-up

TypeScript remains on `^6.0.3` because `ts-jest` 29.4.15 declares a `typescript >=4.3 <7` peer dependency. Retry the
upgrade after a released `ts-jest` version accepts TypeScript 7, then verify it with `npm ci`, `npm run lint`,
`npm run format:check`, `npx tsc --noEmit`, `npm run build`, and `npm run test:coverage`.

## License

MIT
