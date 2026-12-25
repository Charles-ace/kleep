<div align="center">

<img src="docs/media/kleep-mark.svg" alt="Kleep" height="88" />

# Kleep

[![Live](https://img.shields.io/badge/live-kleep--six.vercel.app-D7FF3F?labelColor=0D1B17)](https://kleep-six.vercel.app)
[![Demo video](https://img.shields.io/badge/demo_video-97s_%C2%B7_v3_live_run-E4473A?labelColor=0D1B17)](https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4)
![Network](https://img.shields.io/badge/Stellar-testnet-12352B?labelColor=0D1B17)
![Contracts](https://img.shields.io/badge/Soroban-Rust_1.100-12352B?labelColor=0D1B17)
![Tests](https://img.shields.io/badge/contract_tests-21%2F21-1E9E6A?labelColor=0D1B17)
![License](https://img.shields.io/badge/license-MIT-D7FF3F?labelColor=0D1B17)

### If your dollar stops being a dollar, you get paid.

Pick a floor. If Reflector prints below it for 8 of 10 five-minute ticks, the contract pays the full cover.<br/>
If the floor holds, the premium is gone.

**[Open the live demo](https://kleep-six.vercel.app)** · **[Watch the demo video](https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4)** · **[Try the workspace](https://kleep-six.vercel.app/app)** · **[Check the evidence](docs/EVIDENCE.md)** · **[Read the truth table](docs/REAL_VS_MOCKED.md)** · **[Design grammar](docs/DESIGN.md)**

Built for **Stellar Hacks: Full Orbit** (DoraHacks). Stellar **testnet only** — no real money, no real coverage, not audited, not financial advice.

</div>

> **Demo video (v3, 97.5 s):** recorded against the live v3 app on 2026-12-25 in one fresh browser session. It shows the plain-English landing and live markets, a real per-visitor payout (policy #13, tx `7559892a…61e9f4`, balance 990 → 1,990 KUSD), a real `PriceHeld` (#6) rejection for healthy USDC policy #1, and a demo-wallet buy (policy #24). See [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

**Contents** · [The problem](#the-problem) · [How it works](#how-it-works) · [The three markets](#the-three-markets) · [Truth labels](#truth-labels) · [Try it in two minutes](#try-it-in-two-minutes) · [On-chain records](#on-chain-records) · [The keeper](#the-keeper) · [Architecture](#architecture) · [Run it locally](#run-it-locally) · [Repo layout](#repo-layout) · [Limits](#status-and-unfinished-scope) · [Submission draft](docs/SUBMISSION.md)

![Kleep landing page — live prices, payout proof and the two test cards](docs/media/kleep-cover.png)

## The problem

A stablecoin is only useful if it stays near a dollar. A holder can read the price minute by minute, but reading it does not pay for the damage when a peg breaks. Kleep turns that price path into a contract: the holder pays a small fee, the pool reserves the full cover at purchase, and a real oracle decides whether the floor broke.

The user is someone holding USDT or USDC on Stellar. The underwriter is someone who locks money in the pool and earns the fees. In this build the underwriter is us, and we say so.

## How it works

1. **The underwriter deposits** test dollars into a market pool. Free money can be withdrawn; reserved cover can never be withdrawn by the admin.
2. **The buyer pays the fee.** `buy` reads Reflector's newest price, checks the buy rules, moves the full cover from free to reserved, and records `bought_at`, `eligible_from`, `ends_at` and `claim_deadline` on the policy.
3. **The policy waits.** Real USDT/USDC policies wait 24 hours before any window can be claimed and run for 8 days total (24-hour wait + 7 protected days). The XLM demo policy waits one tick.
4. **Anyone can call `claim`**, but the payout always goes to the **policy owner**. The contract re-reads ten aligned Reflector ticks (45 minutes) and pays the full cover once if every found reading is strictly below the floor and at least 8 readings exist. On the v3 demo market, the policy owner is a per-policy throwaway testnet key — the key the app hands a visitor so they can send the claim themselves and watch that account's balance rise.
5. **If nobody claims in time, the payout is lost.** After the 6-hour claim deadline, anyone can call `release` and the reserved cover returns to the free pool.

There is no upgrade, no pause, no admin setter for the oracle, and no admin path that moves reserved money. The constructor stores admin, token and oracle once. The underwriter can only `deposit` and `withdraw` free money.

### The three markets

Markets are created once at deployment and never change. DAI is excluded (only 3 of 10 readings in the Gate 0 probe).

| Market | Asset | Floor | Waiting time after buying | Cover length | Label |
|---|---|---|---|---|---|
| 1 | USDT (Stellar classic asset) | `$0.98` | **24 hours** | 8 days (24h wait + 7 protected days) | **REAL** |
| 2 | USDC (Stellar classic asset) | `$0.98` | **24 hours** | 8 days (24h wait + 7 protected days) | **REAL** |
| 3 | XLM (native, priced by Reflector) | `$0.50` (far above spot) | next tick | 24 hours | **DEMO** |

### Buy rule

`buy(buyer, market, cover)` rejects with named errors if:

- `StalePrice` (#9) — the newest Reflector price is older than 10 minutes. Applies to every market.
- `AlreadyBelowFloor` (#8) — spot is already below the floor. **Real markets only.**
- `PriceShaky` (#11) — any of the last 10 readings is below `$0.995`, or fewer than 8 exist. **Real USDT/USDC markets only.** The XLM demo is exempt.
- `PoolShort` (#10) — the free pool cannot reserve the full cover.

On success the buyer pays `fee_bps` of the cover in KUSD (the fee joins the free pool), the cover moves from free to reserved, and the policy is recorded. On real markets `eligible_from` is the first 5-minute tick at or after `bought_at + 24 hours`; on the XLM demo it is the next tick.

### Claim rule

`claim(policy_id, window_start)` is permissionless and pays the policy owner. A window is 10 ticks: `window_start + i * 300` for `i = 0..9`. It pays the full cover once if **all** of these hold:

1. `window_start` is aligned to a 300-second Reflector tick (`NotAligned`, #1).
2. `window_start >= eligible_from` (`TooEarly`, #2).
3. The last tick `window_start + 9 * 300` is `<= ends_at` (`ClaimClosed`, #4).
4. The last tick is in the past: `now > window_start + 9 * 300` (`WindowNotFinished`, #3).
5. `now <= claim_deadline` — 6 hours after the policy end (`ClaimClosed`, #4).
6. At least 8 of the 10 readings exist (`NotEnoughReadings`, #5).
7. Every reading that exists is **strictly below** the floor (`PriceHeld`, #6).
8. The policy is still Open (`AlreadyPaid`, #7).

Missing ticks are not breaches — they simply do not count toward the eight. One found reading at or above the floor blocks the whole window. After the claim deadline, anyone can call `release(policy_id)` and the reserved cover returns to the free pool.

### Time and oracle history: read this before buying

**Claims depend on roughly 21 hours of oracle price history, and a payout not claimed in time is lost.** A claim is never decided from one live price: the contract re-reads ten Reflector ticks across a 45-minute window (with at least 8 present), and that window has to sit after the waiting time and finish inside the term. The XLM demo policy lives 24 hours, so its later claim windows rest on the better part of a day of on-chain price history (~21 hours of usable history after the first eligible ticks). The real USDT/USDC markets apply the same ten-tick rule over an 8-day term (24-hour wait + 7 protected days). If the oracle history is missing ticks, your window can fail; and if nobody claims before the 6-hour deadline, the cover returns to the pool and the payout is gone.

**A crash that is predicted more than a day ahead can still be bought into.** The 24-hour wait on USDT/USDC applies before a policy becomes eligible to claim — it does not stop a purchase today. If the market is still healthy at purchase time (spot at or above the floor, and all of the last ten readings at or above `$0.995` with at least eight present), cover can be bought now, becomes claimable after the 24-hour wait, and can pay on a depeg that arrives later in the 8-day term.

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

All thirteen break tests (the eleven above plus two window-timing tests) pass in the contract suite — **21/21** tests. Raw output and hashes: [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

```mermaid
stateDiagram-v2
    [*] --> Open: buy — fee taken, full cover reserved
    Open --> Open: wait — eligible_from (next tick or +24h)
    Open --> Paid: claim — 8+/10 found ticks, all below floor
    Open --> Released: release after claim_deadline
    Paid --> [*]
    Released --> [*]: reserved cover returns to free pool
```

## Truth labels

Every claim in the UI and docs carries one of these labels:

| Label | Meaning |
|---|---|
| **REAL** | Live Reflector oracle prices on Stellar testnet (14 decimals, 5-minute ticks) and immutable Kleep contract rules with real testnet payouts |
| **DEMO** | The XLM demo market: `is_demo = true` immutable flag sets a floor above spot and is exempt from the real-market buy-time `AlreadyBelowFloor` and `PriceShaky` checks only |
| **STAND-IN** | Test dollar `KUSD` (a custom 7-decimal token we deploy and faucet), and the testnet keeper/underwriter accounts |
| **PLACEHOLDER** | Fee rates (100 bps = 1% on every market), chosen to exercise the fee path, not calibrated |

> **DEMO:** `is_demo = true` immutable flag sets floor above spot and skips the buy-time `AlreadyBelowFloor` and real-market `PriceShaky` checks only; stale-price, solvency, and all 7 on-chain claim rules are identical to real markets.

Full table, including every real / stand-in item: [`docs/REAL_VS_MOCKED.md`](docs/REAL_VS_MOCKED.md).

## Try it in two minutes

Open **[kleep-six.vercel.app](https://kleep-six.vercel.app)**. No sign-up, no extension and no funded wallet. The landing page shows the live spot prices against each floor and links straight to both tests.

| What to do | What you should see |
|---|---|
| Press **Try the payout** (or open [`/app#payout`](https://kleep-six.vercel.app/app#payout)) | A ripe XLM **DEMO** policy whose owner is a throwaway testnet key. Every found reading is below `$0.50`; the claim simulation returns `10000000000` base units (1,000 KUSD). Press **Try the payout** and the app hands your browser that policy's throwaway owner key, signs and sends the claim, and shows the account's KUSD balance rise (990 → 1,990 KUSD) with the transaction hash. One claim per browser visitor. |
| Press **Try to cheat** (or open [`/app#cheat`](https://kleep-six.vercel.app/app#cheat)) | A healthy USDC **REAL** policy whose ten ticks all sit at or above `$0.98`. The live contract rejects the claim with `Error(Contract, #6)` = `PriceHeld`; nothing moves. |
| Open the demo wallet section | One click generates a throwaway Stellar keypair in the browser, funds it with Friendbot, and faucets 1,000 KUSD. Then buy 1,000 KUSD of XLM demo cover (10 KUSD fee, **PLACEHOLDER** rate). The policy is owned by your demo wallet. |

### How the per-visitor payout works

- The keeper seeds the XLM demo market with policies owned by per-policy throwaway testnet keys. The key for policy `n` is `HMAC-SHA256(DEMO_KEY_MASTER, "kleep-demo-owner-v1:" + n)` used as an Ed25519 seed; the master never leaves the server's environment. These are never the admin, underwriter, keeper or KUSD issuer keys.
- A browser keeps one random visitor id in `localStorage`. **Try the payout** asks `/api/payout` for a ripe policy; the server re-simulates `claim` to confirm the policy still pays, then returns that one policy's throwaway key. The browser verifies the key matches the on-chain policy owner, signs the claim, submits it through `/api/submit`, and shows the balance before and after plus the transaction hash. The claim is permissionless and pays the policy owner — the throwaway key the visitor was just handed.
- If two visitors race for the same policy, the loser sees `AlreadyPaid` (#7), skips that policy and is offered the next ripe one. If none are left, the UI says so and shows the read-only claim simulation instead. The keeper keeps at least five ripe demo policies and never claims demo policies.
- The claim record is stored in that browser's `localStorage`, so one browser visitor claims once; clearing site data would let the same browser claim another policy. There is no account or server-side identity.
- **Run payout check** remains a read-only contract simulation on the displayed ripe card, and **Try to cheat** is a read-only simulation on the healthy USDC policy. The XLM demo and workspace are shown here:

![Kleep workspace /app — live markets, payout and cheat cards, demo wallet](docs/media/app-workspace.png)

### What the one-click demo wallet does

1. Generates a throwaway Stellar keypair in your browser (`@stellar/stellar-sdk`), kept in `sessionStorage`, gone when the tab closes.
2. Funds it with testnet XLM via Friendbot.
3. Calls the public `faucet` on the KUSD stand-in token to mint 1,000 KUSD (**STAND-IN** test dollars).
4. Lets you buy 1,000 KUSD of XLM demo cover (10 KUSD fee). The secret never leaves the browser: the server prepares unsigned XDR, the browser signs, `/api/submit` sends.

A demo-wallet-owned policy needs about 45 minutes of live prices before its first finished window; the keeper never claims it, and it is not one of the keeper's throwaway-key policies. To claim a policy your own demo wallet bought, use the CLI (`stellar contract invoke ... claim`) or its key directly; the keeper's demo policies are the ones handed out by **Try the payout**.

## On-chain records

Everything is on **Stellar testnet**.

| Thing | Contract / account | Explorer |
|---|---|---|
| Kleep contract (v3, active; same WASM as v2; 8-day real term) | `CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6) |
| Kleep contract (v2, historical; 24h real wait + `PriceShaky`, 7-day real term) | `CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU) |
| Kleep contract (v1, historical; 1h wait, no `PriceShaky`) | `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH) |
| KUSD stand-in token | `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5) |
| Reflector oracle (external) | `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63) |
| Keeper account | `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L) |
| Underwriter / admin account | `GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A) |

Recorded evidence in [`docs/EVIDENCE.md`](docs/EVIDENCE.md): v3 deploy tx `b563fcc006b3de850ed9ca9696931e8021f6bd13b7cf2bbe583c94655320505f` reusing the verified v2 WASM SHA-256 `845356f6b37b7e6057efc4b164283ff1eedbc31e03ee579465164035c201383a`; v3 markets 1–3 with waiting times `86400` / `86400` / `0` and cover lengths `691200` / `691200` / `86400`; two healthy USDC policies (#1 `2a152abd…1cdf0e`, #2 `3da26732…4896f3`) bought before demo seeding; 16 XLM demo policies (#3–#18) owned by derived throwaway keys (first buy `72c04697…ca21ba`, last `cb08df9c…a21453`); v3 first per-visitor payout `762ca176f072f076a3545baa4a5bed5285b0caec9a5dabe2f8788e36c364f992` (policy #14, throwaway owner `GBPSIFGF…QIQWL`, balance 990 → 1,990 KUSD, 10/10 ticks below `$0.50`, highest `$0.11695`, ledger `6416627`); v3 healthy USDC `PriceHeld` rejection tx `be98854a660376f8bbf6410ab7998247bf136249d5b9e259dabd145c607ad0d3` (policy #1, window `1798190400`, 10/10 readings `$0.999687`–`$0.999705` at or above the `$0.98` floor, contract error `#6`, RPC status `FAILED`, ledger `6433969`, fee charged `5,603` stroops, no state change; [`evidence/v3-rejection-tx.json`](evidence/v3-rejection-tx.json)); plus the historical v2 payout `ff00c97fca85ab6175ef7c08e10f4b6d5973c068bc1281dfa7670c691d0f6492` (v2 contract, labelled v2) and the 21/21 test output.

The Kleep constructor stores admin, token and oracle once. There are **no setters, no upgrade path, and no admin function that changes the oracle or moves reserved money**. `withdraw` rejects anything that would dip into reserved cover.

## The keeper

[`.github/workflows/keeper.yml`](.github/workflows/keeper.yml) runs **every 10 minutes** (GitHub's fastest cron) and can also be started manually via `workflow_dispatch`. It needs two repository secrets: `KEEPER_SECRET` (the keeper signing key) and `DEMO_KEY_MASTER` (64 random hex chars, the HMAC seed for throwaway demo owner keys).

Every run, [`scripts/keeper.mjs`](scripts/keeper.mjs):

1. Reads all markets and policies from the Kleep contract.
2. Scans every Open policy. For **real USDT/USDC policies only**, claims the latest finished 10-tick window when the simulated claim would pay. **It never auto-claims demo policies.**
3. Releases any Open policy whose 6-hour claim deadline has passed, returning reserved cover to its pool.
4. Keeps the XLM demo market stocked: tops up to `TARGET_ACTIVE_DEMO = 16` active demo policies (a buffer above `MIN_RIPE_DEMO = 5`, because each payout consumes a ripe policy and a replacement takes ~45 minutes to ripen). Each demo policy runs 24 hours. For each new demo policy it derives that policy's throwaway owner key from `DEMO_KEY_MASTER`, funds the child account with 2 XLM from the keeper via Horizon `createAccount`, calls the public KUSD faucet for it (1,000 KUSD), and buys the 1,000 KUSD XLM demo cover signed by the child key (10 KUSD fee). The keeper never claims or sweeps the child account. If the keeper's own KUSD runs low for fees it calls the public faucet.
5. Keeps the **"Try to cheat"** card alive: maintains `TARGET_FRESH_REAL = 2` Open USDC policies whose claim deadlines are more than **36 hours** away, buying 100 KUSD-cover USDC policies (fee 1 KUSD) when needed. Real-market policies need ~25 hours before a finished claim window exists, so the 36-hour buffer buys replacements in time for them to ripen before the old ones expire.

On v3 the keeper seeded 2 healthy USDC policies (#1–#2) first so their 24-hour clock started immediately, then 16 XLM demo policies (#3–#18) owned by derived throwaway keys. The raw seed log is [`evidence/keeper-seed-v3.jsonl`](evidence/keeper-seed-v3.jsonl). GitHub Actions scheduled runs have multi-hour delays because of GitHub cron throttling; the runs are one-shot and idempotent, and claims stay permissionless.

Run it locally:

```bash
KEEPER_SECRET=<secret of the keeper keypair> DEMO_KEY_MASTER=<64-hex master> npm run keeper:once   # one pass
KEEPER_SECRET=<secret> DEMO_KEY_MASTER=<64-hex master> npm run keeper                              # every 10 minutes
```

PowerShell: `$env:KEEPER_SECRET = "..."; $env:DEMO_KEY_MASTER = "..."; npm run keeper:once`.

`KEEPER_SECRET` and `DEMO_KEY_MASTER` are the two secrets in the project. Both are GitHub Actions secrets; `DEMO_KEY_MASTER` is also a sensitive production environment variable on Vercel, used by `/api/payout`. Neither may ever be committed. The browser only receives one policy's derived throwaway key at a time from `/api/payout`.

## Architecture

```mermaid
flowchart LR
    UI["Next.js landing / and workspace /app"] --> API["Next.js API routes<br/>prices · state · payout · balance · simulate-claim · prepare · submit · wallet/fund"]
    API --> CHAIN["apps/web/lib/chain.js<br/>read-only RPC + simulations"]
    API --> OWNER["apps/web/lib/demo-owner.js<br/>HMAC-derived throwaway demo keys"]
    CHAIN --> RPC["Stellar testnet Soroban RPC"]
    RPC --> KLEEP["Kleep contract<br/>immutable markets, policies, pools"]
    RPC --> ORACLE["Reflector oracle<br/>REAL 5-minute ticks"]
    RPC --> KUSD["KUSD token<br/>STAND-IN"]
    WALLET["Browser session wallet<br/>Friendbot + KUSD faucet"] --> API
    CRON["GitHub Actions keeper<br/>every 10 min"] --> KLEEP
    CRON --> KUSD
    CRON --> OWNER
```

| Component | Responsibility |
|---|---|
| [`apps/web`](apps/web) | Next.js 16 and React 19. Landing `/`, workspace `/app`, API routes under `apps/web/app/api`, styling in `apps/web/app/*.css`. The hosted app runs on Vercel. |
| [`apps/web/lib/chain.js`](apps/web/lib/chain.js) | All RPC reads, live market assembly, visitor-aware state for the payout and cheat cards, payout key assignment with live claim simulation, prepared transactions and Friendbot helpers. |
| [`apps/web/lib/demo-owner.js`](apps/web/lib/demo-owner.js) | Derives per-policy throwaway demo owner keypairs from `DEMO_KEY_MASTER` with HMAC-SHA256 and checks that a policy's owner matches its derived key. |
| [`packages/contracts/kleep`](packages/contracts/kleep) | Soroban contract source and 21 tests (13 break tests plus payout, release, auth, views and demo rules). |
| [`packages/contracts/kleep-usd`](packages/contracts/kleep-usd) | KUSD stand-in token source and test. |
| [`scripts/keeper.mjs`](scripts/keeper.mjs) | Hosted keeper run as a one-shot job by GitHub Actions. |
| [`scripts/check-backend.mjs`](scripts/check-backend.mjs) | Live read-only backend smoke test (prices, state, payout simulation, cheat simulation). |
| [`tests/`](tests) | Playwright browser checks for the landing, workspace, payout simulation, per-visitor claim, none-left fallback and demo wallet. |

The only stub oracle lives inside `#[cfg(test)]` in `packages/contracts/kleep/src/lib.rs`; it is not compiled into the deployed WASM. There are no replay scripts and no fake oracle responses in the deployed contracts or the app.

## Run it locally

Requirements: **Node.js 24** and npm. No Docker, no API keys, no funded wallet.

```bash
npm install
npm start
```

`npm start` builds the Next.js app and serves it at **http://localhost:3000**. That is the one start command. For development with hot reload use `npm run dev`; to build only use `npm run build`.

No environment variables are needed to open the landing page or `/app`, or to run the read-only simulations. The app reads the live Stellar testnet RPC and simulates claims server-side; a demo wallet is generated in your browser tab and only the public address ever reaches the server.

To exercise the **Try the payout** handover locally, start the server with the same `DEMO_KEY_MASTER` the demo policies were seeded with: `$env:DEMO_KEY_MASTER = "<64 hex chars>"; npm run dev`. Without it, `/api/payout` refuses to hand out a key and the card falls back to the read-only simulation. Never commit the master.

### Verify it without keys

```bash
npm run verify:backend                          # live prices, state, payout + cheat simulations
npm run verify:landing -- http://localhost:3000 # landing desktop + mobile layout, CTA anchors
npm run verify:app     -- http://localhost:3000 # workspace desktop + mobile
npm run verify:payout  -- http://localhost:3000 # clicks Run payout check (read-only simulation)
npm run verify:visitor -- http://localhost:3000 # real per-visitor claim: hands key, sends claim, shows balance rise (consumes one ripe demo policy)
npm run verify:payout-fallback -- http://localhost:3000 # checks the none-left message + simulation fallback
npm run verify:wallet  -- http://localhost:3000 # creates throwaway demo wallet, faucets KUSD, buys demo cover
```

The browser checks use installed Chromium (`playwright-core` cache, `CHROME_PATH`, or system Chrome/Edge); screenshots go to `tests/.artifacts/` (ignored).

### Build and test the contracts

Requires Rust (the deployed build used Rust 1.100.1) with the `wasm32v1-none` target.

```bash
cd packages/contracts/kleep && ./build.sh       # cargo test --release + wasm build + sha256
cd ../kleep-usd && ./build.sh                   # KUSD stand-in token
```

Expected Kleep test result: **21 passed**. The deployed build used `STELLAR_CLI_VERSION=30.1.0`; the verified WASM SHA-256 is recorded in [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

## Repo layout

```
apps/
  web/                    Next.js 16 app: landing /, workspace /app, API routes, styles
    app/                  App Router pages, API routes, CSS
    components/           floor lane, reading dots, live markets, Kleep workspace
    lib/                  config (public addresses), format helpers, chain client, demo owner keys
packages/
  contracts/
    kleep/                Soroban contract source + 21 tests
    kleep-usd/            KUSD stand-in token source + test
scripts/
  keeper.mjs              keeper (--once or loop)
  check-backend.mjs       live read-only backend smoke test
tests/                    Playwright browser checks + README
docs/
  DESIGN.md               approved "Quiet Ledger" design grammar
  EVIDENCE.md             deployment, test, payout and verification evidence
  REAL_VS_MOCKED.md       every REAL / DEMO / STAND-IN / PLACEHOLDER item
  SUBMISSION.md           DoraHacks submission draft (not submitted yet)
  media/                  cover, workspace screenshot, mark
evidence/
  keeper-seed-v2.jsonl         raw v2 keeper seeding log
  keeper-seed-v3.jsonl         raw v3 keeper seeding log (2 USDC first, then 16 derived-key demo policies)
  keeper-clean-run-v3.jsonl    clean v3 keeper pass after seeding (no demo claim)
  v3-rejection-tx.json         raw summary: real failed v3 claim tx (policy #1, PriceHeld #6, ledger 6433969)
  v3-rejection-local.log       live backend + state check after the healthy USDC window
  v3-visitor-payout-local.log  raw browser run: real per-visitor claim of policy #14 (first v3 payout)
  v3-payout-fallback-local.log raw browser run: none-left message + read-only simulation fallback
  v3-visitor-payout-copy2.log  raw browser run after plain-English copy: real per-visitor claim of policy #15
  v3-wallet-check-copy2.log    raw browser run after plain-English copy: demo wallet + XLM demo buy (policy #19)
  v3-live-*.log                raw live browser, backend, keeper and judge-timing checks against Vercel production
.github/workflows/        keeper workflow (every 10 minutes)
AGENTS.md                 notes for agents working on this repo
LICENSE                   MIT
```

## Status and unfinished scope

Active on Stellar testnet: v3 contract deployed from the same verified WASM with USDT/USDC `waiting_time = 86400` and `cover_length = 691200` (8 days = 24h wait + 7 protected days); three markets seeded; 2 healthy USDC policies seeded first and 16 XLM demo policies owned by derived throwaway keys; v3 keeper passes clean; **first real v3 per-visitor payout confirmed** (policy #14, tx `762ca176…64f992`, throwaway owner balance 990 → 1,990 KUSD, ledger `6416627`); **first v3 healthy USDC `PriceHeld` rejection confirmed** (policy #1, tx `be98854a…0ad0d3`, 10/10 readings `$0.999687`–`$0.999705` vs the `$0.98` floor, contract error `#6`, RPC status `FAILED`, ledger `6433969`, no state change). After both were confirmed, the live Vercel app and GitHub Actions keeper were repointed to v3 on 2026-12-25 (production deployment `dpl_CcE9w8ihYv7zK5KQY5cxY2W5rZDf`, commit `49975ef`). Live browser checks passed against https://kleep-six.vercel.app: landing and workspace layouts, payout simulation, real per-visitor claims (policy #8 tx `46141dee…23ad9e`; timed judge run policy #11 tx `23820d0c…390943`, balance 990 → 1,990 KUSD, 14.93 s end-to-end), none-left fallback, demo-wallet buy (policy #20), and a live `PriceHeld` (#6) simulation on healthy USDC policy #1. A GitHub Actions v3 keeper run (`51769867973`, success) bought replacement derived-key demo policies #21–#23 with matching owners and never claimed a demo policy. 11 keyable ripe demo policies remained after the timed run (≥5). The v3 demo video (97.5 s) is recorded and linked above. Historical v2 and v1 evidence is kept, labelled by version.

Not done / known limits:

- **No Freighter / wallet-extension integration.** The app uses its own one-click browser-generated testnet wallet. This is optional scope in the original brief and is not implemented; nothing else depends on it.
- **No physical-phone test.** Layout was checked at desktop 1440×900 and mobile 390×844 viewport sizes in Chromium, not on a real phone. **NOT DONE** on a physical device.
- **Testnet only.** KUSD is a stand-in test dollar, the keeper account is a stand-in underwriter, and the 1% fee is a placeholder. Do not send real funds.
- **No audit.** This is hackathon code.
- **Keeper cadence is GitHub Actions cron (~10 minutes, sometimes delayed for hours).** If Actions pause or either secret is missing, demo replenishment and real claims stop until the next successful run; claims remain permissionless, so anyone can call `claim`/`release` directly.
- **The UI only sells XLM demo cover.** There is no buy button for real USDT/USDC markets; the app only simulates claims on existing real-market policies. The contract itself allows anyone to `buy` on any market subject to that market's rules.
- **Per-visitor payout is one claim per browser, not an account.** The claimed record lives in `localStorage`; clearing site data lets the same browser claim another ripe policy. Only derived throwaway-key demo policies are handed out by **Try the payout** — never keeper, admin, underwriter or issuer keys, and never a keeper-owned real policy. A policy your own demo wallet bought must be claimed with the CLI; the keeper never claims it.
- **DoraHacks submission is NOT DONE.** Waiting on user login and pre-submission sign-off; draft fields are in [`docs/SUBMISSION.md`](docs/SUBMISSION.md).

See [`docs/EVIDENCE.md`](docs/EVIDENCE.md) for what was actually run, when, and with which transaction hashes.

## License

[MIT](./LICENSE)
