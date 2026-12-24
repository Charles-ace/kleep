# AGENTS.md — working on Kleep

Read this before changing anything. Kleep is a live hackathon prototype on **Stellar testnet**; the deployed contract is immutable and already seeded, so most changes belong in the app, keeper, docs, or tests — not in deployed state.

## What this is

Parametric downside cover for stablecoins. Markets are immutable at creation; the contract reads Reflector prices and pays the full cover when 8 of 10 five-minute ticks print below the floor. See `README.md` for the rules and `docs/DESIGN.md` for the approved design grammar ("Quiet Ledger", chartreuse `#D7FF3F`, Bone, Paper, Ink, Deep Pine, Cover Green, Held Red; Bricolage Grotesque / Instrument Sans / JetBrains Mono; floor-line motif; no gradients or glassmorphism).

## Ground rules

1. **Never redeploy or replace the deployed contracts without explicit user approval.** Active Kleep **v3** (same verified WASM as v2, deployed 2026-12-24 after explicit user approval; USDT/USDC `waiting_time = 86400`, `cover_length = 691200`, XLM demo unchanged): `CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6`. Historical Kleep **v2** (24-hour real wait, 7-day cover_length; left untouched on-chain; app/keeper were on it until v3 had a confirmed payout and rejection): `CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU`. Historical Kleep **v1** (1-hour real wait, no `PriceShaky`; left untouched on-chain): `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH`. Deployed KUSD: `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`. Constants live in `apps/web/lib/config.js`. Future replacements need the same approval and a new Gate 0 evidence record.
2. **No upgrades, no admin setters for the oracle, no admin path that moves reserved money.** The constructor stores admin, token and oracle once. `withdraw` can only take free money; reserved cover is released only after the claim deadline via `release`.
3. **Only Reflector prices.** No other oracle, no fallback price, no mock/replay data in deployed code. The only stub oracle is inside `#[cfg(test)]` in `packages/contracts/kleep/src/lib.rs`.
4. **Keep the demo exemption narrow.** `Market.is_demo` is immutable. DEMO markets keep their own rules: waiting is next tick, and they skip **only** the buy-time `AlreadyBelowFloor` and real-market `PriceShaky` checks. `StalePrice`, `PoolShort` and all seven claim rules apply identically to every market. Do not "fix" the demo floor to make it realistic — the demo market exists to demonstrate a payout.
5. **Truth labels are part of the product.** Every claim about what is real carries one of: `REAL`, `DEMO`, `STAND-IN`, `PLACEHOLDER`. See `docs/REAL_VS_MOCKED.md`. Do not remove labels from the UI, and keep the XLM demo disclosure exact:
   > DEMO: `is_demo = true` immutable flag sets floor above spot and skips the buy-time `AlreadyBelowFloor` and real-market `PriceShaky` checks only; stale-price, solvency, and all 7 on-chain claim rules are identical to real markets.
6. **Real-market buy and timing rules.** `buy` rejects `StalePrice` on every market, `AlreadyBelowFloor` and `PriceShaky` on real markets only, and `PoolShort` everywhere. `PriceShaky` (#11) means any of the last 10 readings ending at the newest oracle tick is below `$0.995` (`99_500_000_000_000`), or fewer than 8 readings exist. On v3, real USDT/USDC markets are created with `waiting_time = 86_400` (24 hours) and `cover_length = 691_200` (8 days = 24-hour wait + 7 protected days); `eligible_from` is the first tick at or after `bought_at + waiting_time`, so any claim window starting in the first 24 hours returns `TooEarly`. The XLM demo market keeps `waiting_time = 0` (next tick) and a 24-hour term.
7. **Claims are permissionless and pay the policy owner.** Keeper-owned real policies pay the keeper account when claimed. XLM demo policies seeded on v3 are owned by per-policy throwaway testnet keys derived from `DEMO_KEY_MASTER`; `/api/payout` hands one ripe demo policy's throwaway key to a visitor, who signs and sends the claim from the browser and watches that account's KUSD balance rise. Never imply a visitor clicking a claim receives the payout on a keeper-owned real policy, and never hand out the admin, underwriter, keeper or token-issuer key.
8. **The keeper never auto-claims demo policies.** It claims qualifying open real (USDT/USDC) policies, releases expired policies, tops up active XLM demo policies to `TARGET_ACTIVE_DEMO = 16` (with at least `MIN_RIPE_DEMO = 5` ripe), and maintains fresh USDC policies for the cheat card (`TARGET_FRESH_REAL = 2`, 100 KUSD cover each, kept while claim deadline is more than `REAL_FRESH_WINDOW = 36h` away so replacements ripen through the 24h wait). For each new demo policy the keeper derives the policy's throwaway owner key from `DEMO_KEY_MASTER`, funds that child account with 2 XLM via Horizon `createAccount` from the keeper, calls the public KUSD `faucet` for it, and buys the XLM demo cover signed by the child key. It never claims or sweeps the child account.
9. **Secrets never enter the repo, browser bundle, or logs.** Two secrets exist: `KEEPER_SECRET` (keeper signing key) and `DEMO_KEY_MASTER` (64 random hex chars; HMAC-SHA256 seed for throwaway demo owner keys). Both live in GitHub Actions secrets; `DEMO_KEY_MASTER` also lives in Vercel production environment variables (marked sensitive). Never print either, never commit `.env*` files, and never send the master to a browser — only `/api/payout` returns one policy's derived throwaway secret at a time. Run a secret scan before pushing.
10. **Report only real output.** In docs, PRs and summaries, mark anything not run as **NOT DONE**. Do not claim tests, deploys, transactions or screenshots that did not happen.

## Commands

Node 24 is what the app and keeper were verified on. From the repo root:

```bash
npm install
npm run build                 # production build (Next.js 16, Turbopack)
npm start                     # one start command: next build && next start on :3000
npm run dev                   # dev server
npm run keeper:once           # one keeper pass; needs KEEPER_SECRET and DEMO_KEY_MASTER
npm run keeper                # loop every 10 minutes
```

Keeper secrets (never echo into committed files): retrieve `KEEPER_SECRET` from the operator's local Stellar CLI keystore and `DEMO_KEY_MASTER` from the operator's private temp file, then set them only in the shell environment:

```powershell
$env:KEEPER_SECRET = (& <path-to-stellar.exe> --config-dir <stellar-config-dir> keys secret kleep-keeper | Select-Object -First 1).Trim()
$env:DEMO_KEY_MASTER = (Get-Content -Raw <private-master-file>).Trim()
node scripts/keeper.mjs --once
```

The keeper workflow (`.github/workflows/keeper.yml`) runs `npm run keeper:once` every 10 minutes and passes both secrets.

### Contracts (WSL / Linux)

Rust 1.100.1 with target `wasm32v1-none`; Soroban SDK 30.1.0. Build scripts are portable and live beside each contract:

```bash
cd packages/contracts/kleep && ./build.sh
cd packages/contracts/kleep-usd && ./build.sh
```

Expected Kleep test result: **21 passed** (all 13 break tests plus payout/release/auth/demo rules). The WASM SHA-256 of the deployed contract (and the KUSD token) is recorded in [`docs/EVIDENCE.md`](./docs/EVIDENCE.md) from the real upload transaction. v3 reuses the exact v2 WASM (`845356f6b37b7e6057efc4b164283ff1eedbc31e03ee579465164035c201383a`).

Changing contract source does **not** change the deployed addresses above. Any redeploy requires explicit approval and a new Gate 0 evidence record.

## Repo map

- `apps/web/app/page.js`, `apps/web/app/app/page.js` — landing page and `/app`; `apps/web/app/layout.js` loads fonts; `apps/web/app/globals.css`, `apps/web/app/landing.css`, `apps/web/app/app.css` hold all styling.
- `apps/web/components/` — `KleepApp.jsx` (client workspace: polling, per-visitor payout claim, simulations, demo wallet, buy, cheat test), `LiveMarkets.jsx`, `FloorLane.jsx`, `ReadingsGrid.jsx`, `LabelBadge.jsx`, header/footer/logo.
- `apps/web/app/api/*/route.js` — server routes: `prices`, `state`, `payout`, `balance`, `simulate-claim`, `prepare`, `submit`, `wallet/fund`. Allow-listed prepare actions only: `faucet`, `buy_demo_cover` (market 3, fixed 1,000 KUSD cover), `claim`.
- `apps/web/lib/chain.js` — all RPC reads, state assembly (visitor-aware demo payout card and healthy USDC cheat card), payout key assignment, claim simulation, prepared-transaction and Friendbot helpers.
- `apps/web/lib/demo-owner.js` — derives a per-policy throwaway demo owner key from `DEMO_KEY_MASTER` with HMAC-SHA256 (`kleep-demo-owner-v1:<policyId>` → Ed25519 seed); checks `isDemoOwner(policyId, owner)`.
- `apps/web/lib/config.js` — public deployment constants (v3 KLEEP_ID, KUSD, oracle, markets, keeper targets). No secrets.
- `apps/web/lib/format.js` — formatting/rail helpers (note: `FloorLane` takes raw 14-decimal oracle/floor values).
- `scripts/keeper.mjs` — keeper (see rules above).
- `packages/contracts/kleep/src/lib.rs`, `packages/contracts/kleep-usd/src/lib.rs` — contracts and tests.
- `docs/DESIGN.md`, `docs/REAL_VS_MOCKED.md`, `docs/EVIDENCE.md`, `docs/SUBMISSION.md`, `README.md` — keep them in sync with behaviour and real outputs.
- `evidence/keeper-seed-v3.jsonl` (and `keeper-seed-v2.jsonl`, `keeper-seed-v1.jsonl`) — raw keeper seeding logs.

## App behaviour worth knowing

- `/api/state?visitor=...&skip=...` (and optional `address`) returns markets, pools, the selected ripe demo payout card, the selected healthy USDC cheat card, and optionally the wallet's KUSD balance and own policies. It does many live RPC simulations and takes a few seconds; the page polls every 15 seconds and shows skeletons.
- The payout card picks from ripe Open XLM demo policies whose owner matches the derived throwaway key for that policy id. Placement rotates deterministically by visitor id across the available ripe keyable policies so different visitors are offered different policies. No keyed policy available → falls back to a non-keyable ripe demo card for read-only simulation only.
- **Per-visitor payout:** the browser keeps a random visitor id in `localStorage` (`kleep.visitor.v1`). **Try the payout** POSTs `{visitor, skip}` to `/api/payout`. The server re-reads the chain, simulates `claim` on the chosen policy to confirm it still pays, and returns that policy's derived throwaway key plus `balanceBefore`. The browser checks `Keypair.fromSecret(secret).publicKey() === policy.owner`, prepares the claim via `/api/prepare` (`action: "claim"`, `source: owner`), signs with the throwaway key, submits via `/api/submit`, reads `/api/balance` after, and stores the claimed record in `localStorage` (`kleep.claimedPayout.v1`) so the same browser sees the balance rise and tx hash and cannot repeat it. If a claim races and returns `AlreadyPaid` (#7), the client skips that policy and asks `/api/payout` for the next; if none are left, the UI says so and shows the read-only simulation. The keeper never claims these policies.
- The **Run payout check** button remains a read-only `/api/simulate-claim` call on the displayed ripe card.
- The cheat card prefers the lowest-id healthy USDC policy with 10 found readings, then any healthy real policy; `cheat` is null until a real policy has a finished claim window after its 24-hour wait.
- Demo wallet: keypair generated in the browser with `Keypair.random()` (`@stellar/stellar-sdk`), stored in `sessionStorage` under `kleep.demoWallet.v1`; secret never sent to the server. The server prepares unsigned XDR, the browser signs, `/api/submit` sends. Friendbot + KUSD faucet + prepare can lag a ledger, so the client retries.
- Fee math: `fee = cover * fee_bps / 10_000`; on the 1,000 KUSD demo cover the fee is 10 KUSD, so a funded wallet shows 990 KUSD after buying. Each seeded demo child account starts with 1,000 KUSD from the faucet, pays 10 KUSD fee → 990 KUSD before claim, 1,990 KUSD after a 1,000 KUSD payout.
- UI text should continue to explain that claims depend on ~21 hours of oracle price history and an unclaimed payout is lost after the 6-hour deadline, and that a crash predicted more than a day ahead can still be bought into (24h wait only delays claim eligibility; 8-day real term = 24h wait + 7 protected days).

## Testing checklist before pushing

1. `npm run build` passes.
2. `node scripts/check-backend.mjs` equivalent (or curl `/api/prices`, `/api/state`, and POST `/api/simulate-claim` for the payout and cheat cards) confirms `PAY` on the ripe demo policy and `PriceHeld` (#6) on the USDC policy.
3. Browser check of `/` and `/app` at desktop and ~390px width: no console errors, no horizontal overflow, payout simulation passes, per-visitor claim works once (balance rises, tx hash shown) and `visitor-payout-check.mjs` / `payout-fallback-check.mjs` pass against a local server started with `DEMO_KEY_MASTER`, cheat simulation rejects, one-click wallet creates and funds, buying demo cover yields a policy and a tx banner.
4. Keeper dry-run (`npm run keeper:once` with both secrets in env) logs a clean run; confirm it never claims a demo policy and that every new demo owner matches its derived key.
5. Secret scan of the working tree (no `KEEPER_SECRET` / `DEMO_KEY_MASTER` values, no `S...` Stellar secret keys, no GitHub/Vercel tokens, no `.env*`, no logs). `/api/payout` is the only place a derived throwaway secret leaves the server.
6. Update `docs/EVIDENCE.md` with real outputs only.
