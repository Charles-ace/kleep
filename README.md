# Kleep

**Parametric downside cover for stablecoins, on Stellar testnet.**
Pick a floor. If Reflector prints below it for 8 of 10 five-minute ticks, the contract pays the full cover. If the floor holds, the premium is gone.

- **Live app (Vercel):** https://kleep-six.vercel.app
- **Demo video (87 s, real testnet run):** https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4
- **Repository:** https://github.com/Charles-ace/kleep
- **Network:** Stellar **testnet** only. No real money, no real coverage, not audited, not financial advice.

Kleep is a hackathon prototype built for Stellar Hacks: Full Orbit (DoraHacks). Every claim in the UI and in the docs carries a truth label:

| Label | Meaning |
|---|---|
| **REAL** | Live Reflector oracle prices on Stellar testnet (14 decimals, 5-minute ticks) and immutable Kleep contract rules with real testnet payouts |
| **DEMO** | The XLM demo market: `is_demo = true` immutable flag sets a floor above spot and exempts it from the real-market buy-time `AlreadyBelowFloor` and `PriceShaky` checks only |
| **STAND-IN** | Test dollar `KUSD` (a custom 7-decimal token we deploy and faucet), and the testnet keeper/underwriter account |
| **PLACEHOLDER** | Fee rates (100 bps = 1% on every market), chosen to exercise the fee path, not calibrated |

Full table, including the exact XLM demo disclosure: [`REAL_VS_MOCKED.md`](./REAL_VS_MOCKED.md).

---

## How it works

Three markets are created once at deployment and never change:

| Market | Asset | Floor | Waiting time | Length | Kind |
|---|---|---|---|---|---|
| 1 | USDT (Stellar classic asset) | `$0.98` | 24 hours | 7 days | **REAL** |
| 2 | USDC (Stellar classic asset) | `$0.98` | 24 hours | 7 days | **REAL** |
| 3 | XLM (native, priced by Reflector) | `$0.50` (far above spot) | next tick | 24 hours | **DEMO** |

**Buy (`buy(buyer, market, cover)`)** — anyone can buy. The contract reads Reflector's newest price and rejects:

- `StalePrice` (#9) if the newest price is older than 10 minutes.
- `AlreadyBelowFloor` (#8) if spot is already below the floor — **real markets only**.
- `PriceShaky` (#11) if any of the last 10 readings is below `$0.995`, or fewer than 8 exist — **real USDT/USDC markets only**. The XLM demo market is exempt.
- `PoolShort` (#10) if the free pool cannot reserve the full cover.

On success the buyer pays `fee_bps` of the cover in KUSD (fee is added to the free pool), the cover is moved from free to reserved, and a policy records `bought_at`, `eligible_from`, `ends_at` and `claim_deadline`. On the real USDT/USDC markets `eligible_from` is the first 5-minute tick at or after `bought_at + 24 hours`; on the XLM demo market it is the next tick.

**Claim (`claim(policy_id, window_start)`)** — permissionless; the payout always goes to the **policy owner**. It pays the full cover once if and only if:

1. `window_start` is aligned to a 300-second Reflector tick (`NotAligned`, #1).
2. `window_start >= eligible_from` (`TooEarly`, #2).
3. The last tick `window_start + 9 * 300` is in the past (`WindowNotFinished`, #3).
4. That last tick is `<= ends_at` and `window_start <= claim_deadline` (`ClaimClosed`, #4).
5. At least 8 of the 10 readings exist (`NotEnoughReadings`, #5).
6. Every existing reading is **strictly below** the floor (`PriceHeld`, #6).
7. The policy is still Open (`AlreadyPaid`, #7).

Missing readings are not breaches — they simply do not count toward the eight. One found reading at or above the floor blocks the whole window. After `claim_deadline`, anyone can call `release(policy_id)` and the reserved cover returns to the free pool.

### Time and oracle history: read this before buying

**Claims depend on roughly 21 hours of oracle price history, and a payout not claimed in time is lost.** A claim is never decided from one live price: the contract re-reads ten Reflector ticks across a 45-minute window (with at least 8 of them present), and that window has to sit after the waiting time and finish inside the term. The XLM demo policy lives 24 hours, so its later claim windows rest on the better part of a day of on-chain price history (~21 hours of usable history after the first eligible ticks). The real USDT/USDC markets apply the same ten-tick rule over a 7-day term after a 24-hour waiting period. If the oracle history is missing ticks, your window can fail; and if nobody claims before the 6-hour deadline, the cover returns to the pool and the payout is gone.

**A crash that is predicted more than a day ahead can still be bought into.** The 24-hour wait on USDT/USDC applies before a policy becomes eligible to claim — it does not stop a purchase today. If the market is still healthy at purchase time (spot at or above the floor, and all of the last ten readings at or above `$0.995` with at least eight present), cover can be bought now, becomes claimable after the 24-hour wait, and can pay on a depeg that arrives later in the 7-day term.

### Named contract errors

| Code | Name | When the contract says no |
|---|---|---|
| #1 | `NotAligned` | `window_start` is not a 300-second tick |
| #2 | `TooEarly` | window starts before `eligible_from` |
| #3 | `WindowNotFinished` | the tenth tick is not in the past yet |
| #4 | `ClaimClosed` | window leaves the term, or the 6-hour deadline passed |
| #5 | `NotEnoughReadings` | fewer than 8 of 10 readings exist |
| #6 | `PriceHeld` | a found reading is at or above the floor |
| #7 | `AlreadyPaid` | policy already paid or released |
| #8 | `AlreadyBelowFloor` | real-market buy while spot is below floor |
| #9 | `StalePrice` | newest oracle price is older than 10 minutes |
| #10 | `PoolShort` | free pool cannot reserve the cover or honour a withdrawal |
| #11 | `PriceShaky` | real-market buy when any of the last 10 ticks is below `$0.995`, or fewer than 8 exist |

All eleven have break tests in the contract test suite (`21/21` passing; see [`EVIDENCE.md`](./EVIDENCE.md)).

---

## How to run

Requirements: **Node.js 24** and npm. No Docker, no API keys, no funded wallet.

```bash
npm install
npm start
```

`npm start` builds the Next.js app and serves it at **http://localhost:3000**. That is the one start command. For development with hot reload, use `npm run dev`.

You do not need any environment variables to open the landing page or `/app`. The app reads the live Stellar testnet RPC and simulates claims server-side; a demo wallet is generated in your browser tab and only the public address ever reaches the server.

### What you can do on `/app` without a wallet

- **Try the payout** — picks a ripe XLM **DEMO** policy and runs a free `claim` simulation. Every found reading must be below `$0.50`; a simulated payout returns `10000000000` base units (1,000 KUSD).
- **Try to cheat** — picks a healthy USDC **REAL** policy whose ten ticks all sit at or above `$0.98` and asks the live contract to pay it anyway. The simulation fails with `Error(Contract, #6)` = `PriceHeld`, and nothing moves.

### What the one-click demo wallet does

1. Generates a throwaway Stellar keypair in your browser (kept in `sessionStorage`, gone when the tab closes).
2. Funds it with testnet XLM via Friendbot.
3. Calls the public `faucet` on the KUSD token to mint 1,000 KUSD (**STAND-IN** test dollars).
4. Lets you buy 1,000 KUSD of XLM demo cover (10 KUSD fee, **PLACEHOLDER** fee rate). The policy is owned by your demo wallet. The keeper **never** auto-claims demo policies, so your demo policy stays Open until someone calls `claim` (which pays you, the owner) or `release` after the deadline. The app's "Try the payout" card exercises a ripe keeper-owned demo policy, not your newly bought one.

Sending a claim transaction is optional and costs only a testnet network fee. Claim is permissionless and always pays the **policy owner**. On the keeper-owned policies the owner is the keeper account; the claim button sends a valid on-chain claim, but the payout does not go to the clicker. The UI states this next to the button.

### Run the keeper locally

```bash
KEEPER_SECRET=<secret of the keeper keypair> npm run keeper:once   # one pass
KEEPER_SECRET=<secret> npm run keeper                                   # every 10 minutes
```

PowerShell: `$env:KEEPER_SECRET = "..."; npm run keeper:once`.

`KEEPER_SECRET` is the only secret in the project. It is stored in GitHub Actions secrets and must never be committed.

### Build and test the contracts

Requires Rust (the deployed build used Rust 1.100.1) with the `wasm32v1-none` target.

```bash
cd contracts/kleep && ./build.sh       # cargo test --release + wasm build + sha256
cd ../kleep-usd && ./build.sh          # KUSD stand-in token
```

The only stub oracle lives inside `#[cfg(test)]` in `contracts/kleep/src/lib.rs`; it is not compiled into the deployed WASM. There are no replay scripts and no fake oracle responses in the deployed contracts or the app.

---

## The keeper

[`.github/workflows/keeper.yml`](./.github/workflows/keeper.yml) runs **every 10 minutes** (GitHub's fastest cron) and can also be started manually via `workflow_dispatch`. It needs the `KEEPER_SECRET` repository secret.

Every run, [`scripts/keeper.mjs`](./scripts/keeper.mjs):

1. Reads all markets and all policies from the Kleep contract.
2. Scans every Open policy. For **real** USDT/USDC policies only, claims the latest finished 10-tick window when the simulated claim would pay (i.e. every found reading is below the floor). **It never auto-claims demo policies.**
3. Releases any Open policy whose 6-hour claim deadline has passed, returning reserved cover to its pool.
4. Keeps the XLM demo market stocked: counts Open demo policies and buys 1,000 KUSD-cover demo policies until there are `TARGET_ACTIVE_DEMO = 16` active (a buffer above `MIN_RIPE_DEMO = 5`, because each payout consumes one ripe policy and a replacement takes ~45 minutes to ripen; each policy runs 24 hours). If the keeper's KUSD runs low for fees it calls the public faucet.
5. Keeps the **"Try to cheat"** card alive: maintains `TARGET_FRESH_REAL = 2` Open USDC policies whose claim deadlines are more than **36 hours** away, buying 100 KUSD-cover USDC policies (fee 1 KUSD) when needed. Real-market policies need ~25 hours before a finished claim window exists, so the 36-hour buffer buys replacements in time for them to ripen before the old ones expire.

Keeper address (public): `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L`. Underwriter/admin address (public): `GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A`.

---

## Deployed addresses (Stellar testnet)

| Thing | Contract / account | Explorer |
|---|---|---|
| Kleep contract (v2, active; 24h wait + `PriceShaky`) | `CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU` | https://stellar.expert/explorer/testnet/contract/CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU |
| Kleep contract (v1, historical; 1h wait, no `PriceShaky`) | `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH` | https://stellar.expert/explorer/testnet/contract/CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH |
| KUSD stand-in token | `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5` | https://stellar.expert/explorer/testnet/contract/CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5 |
| Reflector oracle (external) | `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` | https://stellar.expert/explorer/testnet/contract/CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63 |
| Keeper account | `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L` | https://stellar.expert/explorer/testnet/account/GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L |
| Underwriter / admin account | `GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A` | https://stellar.expert/explorer/testnet/account/GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A |

The Kleep constructor stores admin, token and oracle once; there are **no setters, no upgrade path, and no admin function that changes the oracle or moves reserved money**. The underwriter can only `deposit` and `withdraw` free money (`withdraw` rejects anything that would dip into reserved cover). Full hashes, transactions and raw outputs are in [`EVIDENCE.md`](./EVIDENCE.md).

---

## Repo layout

```
app/                  Next.js App Router: landing /, app /app, API routes, styles
components/           UI: floor lane, reading dots, live markets, app workspace
lib/                  config (public addresses), format helpers, chain client
scripts/keeper.mjs    keeper (--once or loop)
contracts/kleep/      Soroban contract source + 21 tests
contracts/kleep-usd/  KUSD stand-in token source + test
.github/workflows/    keeper workflow (every 10 minutes)
DESIGN.md             approved "Quiet Ledger" design grammar
REAL_VS_MOCKED.md     every REAL / DEMO / STAND-IN / PLACEHOLDER item
EVIDENCE.md           deployment, test and payout evidence
AGENTS.md             notes for agents working on this repo
```

---

## Status and unfinished scope

Done and verified on Stellar testnet: contract + token deployed, markets seeded, keeper logic running (locally and via GitHub Actions), real demo payout, real `PriceHeld` rejection evidence, tests 21/21, live web app, documentation.

Not done / known limits:

- **No Freighter / wallet-extension integration.** The app uses its own one-click browser-generated testnet wallet. This is optional scope in the original brief and is not implemented; nothing else depends on it.
- **Testnet only.** KUSD is a stand-in test dollar, the keeper account is a stand-in underwriter, and the 1% fee is a placeholder. Do not send real funds.
- **No audit.** This is hackathon code.
- **Keeper cadence is GitHub Actions cron (~10 minutes, sometimes delayed).** If Actions pause or the secret is missing, demo replenishment and real claims stop until the next successful run; claims remain permissionless, so anyone can call `claim`/`release` directly.
- **The UI only sells XLM demo cover.** There is no buy button for real USDT/USDC markets; the app only simulates claims on existing real-market policies. The contract itself allows anyone to `buy` on any market (subject to that market's rules).
- **Your own demo policy cannot be claimed from the UI.** The "Try the payout" card targets a ripe keeper-owned demo policy; a demo-wallet-owned policy has to be claimed with the CLI (`stellar contract invoke ... claim`), or wait until it is picked as the oldest ripe card. The keeper will not claim it for you.
- Screenshots/visual verification were done at desktop and mobile viewport sizes, not on a physical phone.

See [`EVIDENCE.md`](./EVIDENCE.md) for what was actually run, when, and with which transaction hashes.

## License

[MIT](./LICENSE)
