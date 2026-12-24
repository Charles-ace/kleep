<div align="center">

<img src="docs/media/kleep-mark.svg" alt="Kleep" height="88" />

# Kleep

[![Live](https://img.shields.io/badge/live-kleep--six.vercel.app-D7FF3F?labelColor=0D1B17)](https://kleep-six.vercel.app)
[![Demo video](https://img.shields.io/badge/demo_video-87s_%C2%B7_v1_run-E4473A?labelColor=0D1B17)](https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4)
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

> **Demo video note:** the linked 87-second recording is the earlier **v1** run (1-hour real wait, before `PriceShaky`). A v2 re-record is **NOT DONE** yet; it is scheduled after the first healthy USDC claim window ripens on 2026-12-24. See [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

**Contents** · [The problem](#the-problem) · [How it works](#how-it-works) · [The three markets](#the-three-markets) · [Truth labels](#truth-labels) · [Try it in two minutes](#try-it-in-two-minutes) · [On-chain records](#on-chain-records) · [The keeper](#the-keeper) · [Architecture](#architecture) · [Run it locally](#run-it-locally) · [Repo layout](#repo-layout) · [Limits](#status-and-unfinished-scope) · [Submission draft](docs/SUBMISSION.md)

![Kleep landing page — live prices, payout proof and the two test cards](docs/media/kleep-cover.png)

## The problem

A stablecoin is only useful if it stays near a dollar. A holder can read the price minute by minute, but reading it does not pay for the damage when a peg breaks. Kleep turns that price path into a contract: the holder pays a small fee, the pool reserves the full cover at purchase, and a real oracle decides whether the floor broke.

The user is someone holding USDT or USDC on Stellar. The underwriter is someone who locks money in the pool and earns the fees. In this build the underwriter is us, and we say so.

## How it works

1. **The underwriter deposits** test dollars into a market pool. Free money can be withdrawn; reserved cover can never be withdrawn by the admin.
2. **The buyer pays the fee.** `buy` reads Reflector's newest price, checks the buy rules, moves the full cover from free to reserved, and records `bought_at`, `eligible_from`, `ends_at` and `claim_deadline` on the policy.
3. **The policy waits.** Real USDT/USDC policies wait 24 hours before any window can be claimed. The XLM demo policy waits one tick.
4. **Anyone can call `claim`**, but the payout always goes to the **policy owner**. The contract re-reads ten aligned Reflector ticks (45 minutes) and pays the full cover once if every found reading is strictly below the floor and at least 8 readings exist.
5. **If nobody claims in time, the payout is lost.** After the 6-hour claim deadline, anyone can call `release` and the reserved cover returns to the free pool.

There is no upgrade, no pause, no admin setter for the oracle, and no admin path that moves reserved money. The constructor stores admin, token and oracle once. The underwriter can only `deposit` and `withdraw` free money.

### The three markets

Markets are created once at deployment and never change. DAI is excluded (only 3 of 10 readings in the Gate 0 probe).

| Market | Asset | Floor | Waiting time after buying | Cover length | Label |
|---|---|---|---|---|---|
| 1 | USDT (Stellar classic asset) | `$0.98` | **24 hours** | 7 days | **REAL** |
| 2 | USDC (Stellar classic asset) | `$0.98` | **24 hours** | 7 days | **REAL** |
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

**Claims depend on roughly 21 hours of oracle price history, and a payout not claimed in time is lost.** A claim is never decided from one live price: the contract re-reads ten Reflector ticks across a 45-minute window (with at least 8 present), and that window has to sit after the waiting time and finish inside the term. The XLM demo policy lives 24 hours, so its later claim windows rest on the better part of a day of on-chain price history (~21 hours of usable history after the first eligible ticks). The real USDT/USDC markets apply the same ten-tick rule over a 7-day term after a 24-hour waiting period. If the oracle history is missing ticks, your window can fail; and if nobody claims before the 6-hour deadline, the cover returns to the pool and the payout is gone.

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
| Press **Try the payout** (or open [`/app#payout`](https://kleep-six.vercel.app/app#payout)) | A ripe XLM **DEMO** policy. Every found reading is below `$0.50`; the free `claim` simulation returns `10000000000` base units (1,000 KUSD) and the ten reading dots with timestamps. |
| Press **Try to cheat** (or open [`/app#cheat`](https://kleep-six.vercel.app/app#cheat)) | A healthy USDC **REAL** policy whose ten ticks all sit at or above `$0.98`. The live contract rejects the claim with `Error(Contract, #6)` = `PriceHeld`; nothing moves. |
| Open the demo wallet section | One click generates a throwaway Stellar keypair in the browser, funds it with Friendbot, and faucets 1,000 KUSD. Then buy 1,000 KUSD of XLM demo cover (10 KUSD fee, **PLACEHOLDER** rate). The policy is owned by your demo wallet. |

The "Try the payout" card targets a ripe **keeper-owned** demo policy; a newly bought demo-wallet policy needs about 45 minutes of real prices before its first finished window, and the keeper never auto-claims it. An optional on-chain claim button is shown with the plain note that claim is permissionless but pays the policy owner (the keeper on keeper-owned policies). The XLM demo and workspace are shown here:

![Kleep workspace /app — live markets, payout and cheat cards, demo wallet](docs/media/app-workspace.png)

### What the one-click demo wallet does

1. Generates a throwaway Stellar keypair in your browser (`@stellar/stellar-sdk`), kept in `sessionStorage`, gone when the tab closes.
2. Funds it with testnet XLM via Friendbot.
3. Calls the public `faucet` on the KUSD stand-in token to mint 1,000 KUSD (**STAND-IN** test dollars).
4. Lets you buy 1,000 KUSD of XLM demo cover (10 KUSD fee). The secret never leaves the browser: the server prepares unsigned XDR, the browser signs, `/api/submit` sends.

Sending a claim transaction is optional and costs only a testnet network fee. On keeper-owned policies the payout goes to the keeper account, not the clicker; the UI states this next to the button.

## On-chain records

Everything is on **Stellar testnet**.

| Thing | Contract / account | Explorer |
|---|---|---|
| Kleep contract (v2, active; 24h real wait + `PriceShaky`) | `CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU) |
| Kleep contract (v1, historical; 1h wait, no `PriceShaky`) | `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH) |
| KUSD stand-in token | `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5) |
| Reflector oracle (external) | `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63) |
| Keeper account | `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L) |
| Underwriter / admin account | `GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A) |

Recorded evidence in [`docs/EVIDENCE.md`](docs/EVIDENCE.md): v2 WASM SHA-256 `845356f6b37b7e6057efc4b164283ff1eedbc31e03ee579465164035c201383a`, deploy tx `c825f976…c87816`, first real payout of policy #1 in tx `ff00c97fca85ab6175ef7c08e10f4b6d5973c068bc1281dfa7670c691d0f6492`, live `TooEarly` (code #2) on policy #17, and the 21/21 test output.

The Kleep constructor stores admin, token and oracle once. There are **no setters, no upgrade path, and no admin function that changes the oracle or moves reserved money**. `withdraw` rejects anything that would dip into reserved cover.

## The keeper

[`.github/workflows/keeper.yml`](.github/workflows/keeper.yml) runs **every 10 minutes** (GitHub's fastest cron) and can also be started manually via `workflow_dispatch`. It needs the `KEEPER_SECRET` repository secret.

Every run, [`scripts/keeper.mjs`](scripts/keeper.mjs):

1. Reads all markets and policies from the Kleep contract.
2. Scans every Open policy. For **real USDT/USDC policies only**, claims the latest finished 10-tick window when the simulated claim would pay. **It never auto-claims demo policies.**
3. Releases any Open policy whose 6-hour claim deadline has passed, returning reserved cover to its pool.
4. Keeps the XLM demo market stocked: tops up to `TARGET_ACTIVE_DEMO = 16` active demo policies (a buffer above `MIN_RIPE_DEMO = 5`, because each payout consumes a ripe policy and a replacement takes ~45 minutes to ripen). Each demo policy runs 24 hours. If the keeper's KUSD runs low for fees it calls the public faucet.
5. Keeps the **"Try to cheat"** card alive: maintains `TARGET_FRESH_REAL = 2` Open USDC policies whose claim deadlines are more than **36 hours** away, buying 100 KUSD-cover USDC policies (fee 1 KUSD) when needed. Real-market policies need ~25 hours before a finished claim window exists, so the 36-hour buffer buys replacements in time for them to ripen before the old ones expire.

The keeper was seeded with 16 XLM demo policies and 2 healthy USDC policies on v2 (ids 1–18). The raw seed log is [`evidence/keeper-seed-v2.jsonl`](evidence/keeper-seed-v2.jsonl). GitHub Actions scheduled runs have multi-hour delays because of GitHub cron throttling; the runs are one-shot and idempotent, and claims stay permissionless.

Run it locally:

```bash
KEEPER_SECRET=<secret of the keeper keypair> npm run keeper:once   # one pass
KEEPER_SECRET=<secret> npm run keeper                              # every 10 minutes
```

PowerShell: `$env:KEEPER_SECRET = "..."; npm run keeper:once`.

`KEEPER_SECRET` is the only secret in the project. It is stored in GitHub Actions secrets and must never be committed.

## Architecture

```mermaid
flowchart LR
    UI["Next.js landing / and workspace /app"] --> API["Next.js API routes<br/>prices · state · simulate-claim · prepare · submit · wallet/fund"]
    API --> CHAIN["apps/web/lib/chain.js<br/>read-only RPC + simulations"]
    CHAIN --> RPC["Stellar testnet Soroban RPC"]
    RPC --> KLEEP["Kleep contract<br/>immutable markets, policies, pools"]
    RPC --> ORACLE["Reflector oracle<br/>REAL 5-minute ticks"]
    RPC --> KUSD["KUSD token<br/>STAND-IN"]
    WALLET["Browser session wallet<br/>Friendbot + KUSD faucet"] --> API
    CRON["GitHub Actions keeper<br/>every 10 min"] --> KLEEP
    CRON --> KUSD
```

| Component | Responsibility |
|---|---|
| [`apps/web`](apps/web) | Next.js 16 and React 19. Landing `/`, workspace `/app`, API routes under `apps/web/app/api`, styling in `apps/web/app/*.css`. The hosted app runs on Vercel. |
| [`apps/web/lib/chain.js`](apps/web/lib/chain.js) | All RPC reads, live market assembly, state for the payout and cheat cards, claim simulation, prepared transactions and Friendbot helpers. |
| [`packages/contracts/kleep`](packages/contracts/kleep) | Soroban contract source and 21 tests (13 break tests plus payout, release, auth, views and demo rules). |
| [`packages/contracts/kleep-usd`](packages/contracts/kleep-usd) | KUSD stand-in token source and test. |
| [`scripts/keeper.mjs`](scripts/keeper.mjs) | Hosted keeper run as a one-shot job by GitHub Actions. |
| [`scripts/check-backend.mjs`](scripts/check-backend.mjs) | Live read-only backend smoke test (prices, state, payout simulation, cheat simulation). |
| [`tests/`](tests) | Playwright browser checks for the landing, workspace, payout card and demo wallet. |

The only stub oracle lives inside `#[cfg(test)]` in `packages/contracts/kleep/src/lib.rs`; it is not compiled into the deployed WASM. There are no replay scripts and no fake oracle responses in the deployed contracts or the app.

## Run it locally

Requirements: **Node.js 24** and npm. No Docker, no API keys, no funded wallet.

```bash
npm install
npm start
```

`npm start` builds the Next.js app and serves it at **http://localhost:3000**. That is the one start command. For development with hot reload use `npm run dev`; to build only use `npm run build`.

No environment variables are needed to open the landing page or `/app`. The app reads the live Stellar testnet RPC and simulates claims server-side; a demo wallet is generated in your browser tab and only the public address ever reaches the server.

### Verify it without keys

```bash
npm run verify:backend                          # live prices, state, payout + cheat simulations
npm run verify:landing -- http://localhost:3000 # landing desktop + mobile layout, CTA anchors
npm run verify:app     -- http://localhost:3000 # workspace desktop + mobile
npm run verify:payout  -- http://localhost:3000 # clicks Try the payout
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
    lib/                  config (public addresses), format helpers, chain client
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
  keeper-seed-v2.jsonl    raw v2 keeper seeding log
.github/workflows/        keeper workflow (every 10 minutes)
AGENTS.md                 notes for agents working on this repo
LICENSE                   MIT
```

## Status and unfinished scope

Done and verified on Stellar testnet: v2 contract + KUSD token deployed, three markets seeded, keeper logic running locally and via GitHub Actions, real demo payout, real `TooEarly` rejection on the 24-hour wait, `PriceHeld` rejection on the healthy USDC policy, tests **21/21**, live web app, documentation.

Not done / known limits:

- **Demo video re-record is NOT DONE.** The linked 87-second video shows the earlier v1 contract. A v2 recording is pending once the healthy USDC window ripens.
- **No Freighter / wallet-extension integration.** The app uses its own one-click browser-generated testnet wallet. This is optional scope in the original brief and is not implemented; nothing else depends on it.
- **No physical-phone test.** Layout was checked at desktop 1440×900 and mobile 390×844 viewport sizes in Chromium, not on a real phone. **NOT DONE** on a physical device.
- **Testnet only.** KUSD is a stand-in test dollar, the keeper account is a stand-in underwriter, and the 1% fee is a placeholder. Do not send real funds.
- **No audit.** This is hackathon code.
- **Keeper cadence is GitHub Actions cron (~10 minutes, sometimes delayed for hours).** If Actions pause or the secret is missing, demo replenishment and real claims stop until the next successful run; claims remain permissionless, so anyone can call `claim`/`release` directly.
- **The UI only sells XLM demo cover.** There is no buy button for real USDT/USDC markets; the app only simulates claims on existing real-market policies. The contract itself allows anyone to `buy` on any market subject to that market's rules.
- **Your own demo policy cannot be claimed from the UI.** The "Try the payout" card targets a ripe keeper-owned demo policy. A demo-wallet-owned policy must be claimed with the CLI (`stellar contract invoke ... claim`), or wait until it is selected as the oldest ripe card. The keeper will not claim it for you.
- **DoraHacks submission is NOT DONE.** Waiting on user login and pre-submission sign-off; draft fields are in [`docs/SUBMISSION.md`](docs/SUBMISSION.md).

See [`docs/EVIDENCE.md`](docs/EVIDENCE.md) for what was actually run, when, and with which transaction hashes.

## License

[MIT](./LICENSE)
