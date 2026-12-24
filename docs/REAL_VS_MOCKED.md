# Real vs. stand-in vs. demo

Every claim about Kleep carries a label. This file is the full ledger of what is real, what is a stand-in, what is a demo, and what is a placeholder.

Live deployment: **Stellar testnet only**. Nothing here is audited, real coverage, or real money. The app and docs never present testnet outcomes as mainnet outcomes.

| Label | What it means | Used for |
|---|---|---|
| **REAL** | Real data or real on-chain execution on Stellar testnet | Reflector oracle prices; Kleep contract rules and payouts |
| **DEMO** | A real on-chain market whose *floor placement* is deliberately unrealistic so a payout can be demonstrated | XLM demo market (market 3) |
| **STAND-IN** | Play money or a testnet stand-in for a real-world role; it exercises real code but is not the real thing | KUSD test dollar (contract, balances, fees, payouts); the testnet underwriter and keeper accounts |
| **PLACEHOLDER** | A numeric parameter chosen for the prototype, not calibrated from a market | Fee rates (100 bps = 1% on all three markets) |

## Item by item

| Item | Label | Reality |
|---|---|---|
| Reflector oracle | **REAL** | External Reflector oracle at `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` on Stellar testnet. Kleep reads `lastprice(asset)` at buy time and `price(asset, timestamp)` at claim time. Prices use 14 decimals and 300-second ticks. No mock prices, replays or fixture data are served by the deployed contract or the app. |
| Kleep contract | **REAL** | Soroban contract at `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH` on Stellar testnet. Immutable terms, no upgrade path, no admin setters. |
| Contract rules & payouts | **REAL** (testnet) | Every buy, rejection, claim and release is executed by the deployed contract on Stellar testnet. Payouts are real token transfers of KUSD from the contract's reserved pool to the policy owner. They are real *testnet* execution, not real dollars. |
| KUSD test dollar | **STAND-IN** | Custom Soroban token `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`, 7 decimals, with public `faucet` (1,000 KUSD per call), admin `mint`, `transfer`, `balance` and read helpers. It stands in for a stablecoin dollar. All pools, fees, cover and payouts are denominated in KUSD. It is play money. |
| Underwriter / keeper accounts | **STAND-IN** | Two testnet accounts: underwriter/admin `GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A` and automated keeper `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L`. Neither is an insurer, market maker or custodian. The underwriter deposits and withdraws free pool money and creates markets; the keeper calls only public contract functions. Their signing keys live only in the operator's local environment; the keeper key is also a GitHub Actions secret and is never shipped to the browser. |
| Real-market buy rules | **REAL** (testnet) | USDT and USDC buys wait 24 hours after purchase before any claim window is eligible, and reject with `PriceShaky` (#11) if any of the last 10 Reflector readings is below `$0.995` or fewer than 8 exist. See the XLM disclosure below for the demo exemption. |
| XLM demo market (market 3) | **DEMO** | The only deliberately unrealistic market. Floor `$0.50` against an XLM spot around `$0.11`; waiting time is "next tick"; term is 24 hours. |
| Fee rates | **PLACEHOLDER** | `fee_bps = 100` (1%) on all markets. Chosen to exercise the fee path, not a market-calibrated premium. |
| Demo wallet | **STAND-IN** | A throwaway Stellar keypair generated in the visitor's browser tab, funded with free testnet XLM via Friendbot and 1,000 KUSD via the public faucet. Testnet only; never send real funds to it. |
| `$` prices shown in the UI | **REAL** for spot and floor levels | Reflector prices and contract floors rendered as USD values. They are testnet oracle readings, not execution prices on a real market. |

## XLM demo market — exact disclosure

| Market | Label | Disclosure |
|---|---|---|
| XLM demo (market 3) | **DEMO** | DEMO: `is_demo = true` immutable flag sets floor above spot and skips the buy-time `AlreadyBelowFloor` and real-market `PriceShaky` checks only; stale-price, solvency, and all 7 on-chain claim rules are identical to real markets. |

What that means in code (see `packages/contracts/kleep/src/lib.rs`):

- `Market.is_demo` is stored at creation and never changes. `get_market` returns it; the app displays it.
- Real USDT/USDC markets are created with `waiting_time = 86_400` (24 hours); XLM demo keeps `waiting_time = 0` (first tick after purchase).
- `buy` checks `StalePrice` on every market; checks `AlreadyBelowFloor` and the real-market `PriceShaky` rule (last 10 ticks ending at the newest oracle tick: every found reading must be `>= $0.995` and at least 8 must exist) only when `!market.is_demo`; and always checks `PoolShort`.
- `claim` and `preview_claim` apply the same seven rules on every market: `NotAligned` (#1), `TooEarly` (#2), `WindowNotFinished` (#3), `ClaimClosed` (#4), `NotEnoughReadings` (#5), `PriceHeld` (#6), `AlreadyPaid` (#7). `TooEarly` covers any window starting before `eligible_from`, including windows in the first 24 hours after a real-market buy.
- `release` applies to every market identically.
- The demo market is there so the live app always has a ripe policy to demonstrate a payout; the keeper never auto-claims demo policies.

## What is not mocked

- **Deployed bytecode:** the WASM uploaded to Stellar testnet is built from the same `packages/contracts/kleep` and `packages/contracts/kleep-usd` sources in this repo. Build instructions and hashes are in [`EVIDENCE.md`](./EVIDENCE.md).
- **Stub oracle:** the only stub oracle lives inside `#[cfg(test)]` in `packages/contracts/kleep/src/lib.rs` and is used only by unit tests. `#[cfg(test)]` code is excluded from the release/WASM build.
- **No replay scripts:** no fixture prices, recorded oracle responses, or scripted "demo mode" exist in the app or keeper. Every price, policy and pool number shown on `/app` is read live from Stellar testnet RPC.
- **Simulations in the UI:** the "Run payout check" and "Try to cheat" buttons are Stellar RPC `simulateTransaction` calls against the deployed contract. They read live chain state and execute contract logic without submitting a transaction or fee. Sending a claim or buying cover is a real testnet transaction signed by the browser wallet.

## What would be different on mainnet (not built)

None of the following exists in this prototype; do not assume it does:

- No audited stablecoin or SAC integration, no mainnet deployment, no real USDC/USDT pools.
- No real underwriter with real capital; no mainnet admin key management; no upgrade path or oracle-change governance (by design, none exists at all).
- No production-grade wallet security (the demo wallet stores a secret in `sessionStorage`), no KYC/AML, no terms of service, no fiat on/off-ramp.
- No economic validation of the 1% fee or the USDT/USDC floors; both are prototype choices.
