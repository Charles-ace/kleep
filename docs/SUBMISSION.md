# DoraHacks submission — Kleep

Event: Stellar Hacks: Full Orbit
Deadline: 2026-12-29 20:00 UTC
Status: prepared, NOT SUBMITTED (waiting for user login + pre-submission sign-off; v2 contract deployment in progress)

## Fields

- **Project name:** Kleep
- **Tagline:** Parametric downside cover for stablecoins, on Stellar testnet.
- **Repository:** https://github.com/Charles-ace/kleep
- **Live app:** https://kleep-six.vercel.app
- **Demo video:** pending re-record against the v2 contract once the healthy USDC cheat window ripens (~2026-12-24 16:15 UTC). Previous v1 video remains at https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4
- **Kleep contract (testnet, v2):** `CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU`
- **KUSD stand-in token (testnet):** `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`
- **First real testnet payout tx (v2):** `ff00c97fca85ab6175ef7c08e10f4b6d5973c068bc1281dfa7670c691d0f6492`
- **License:** MIT

## Description (long)

Kleep is parametric downside cover for stablecoins on Stellar testnet.

A market fixes its asset, floor, fee, waiting time and term at creation and can never be changed. Kleep reads Reflector (the only oracle it uses). On a real USDT/USDC market, a buy requires a fresh newest price, spot at or above the floor, and all of the last ten readings at or above $0.995 (with at least 8 found); otherwise the buy rejects with `StalePrice` (#9), `AlreadyBelowFloor` (#8) or `PriceShaky` (#11). The buyer pays a fee and opens a policy whose first eligible claim window is after a 24-hour waiting time. A claim is permissionless and pays the full cover to the policy owner if and only if a finished, eligible 10-tick window (five-minute ticks) has at least 8 oracle readings and every found reading is strictly below the floor. One reading at or above the floor holds the payout. Missing readings do not count as breaches. Unclaimed cover returns to the pool after the six-hour claim deadline.

Three immutable markets are deployed on Stellar testnet:
- USDT / floor $0.98 / 24-hour waiting / 7-day term / REAL
- USDC / floor $0.98 / 24-hour waiting / 7-day term / REAL
- XLM demo / floor $0.50 (well above spot) / next tick / 24-hour term / DEMO (exempt from the buy-time `AlreadyBelowFloor` and `PriceShaky` checks only; stale-price, solvency and all 7 claim rules are identical)

What works (verified on Stellar testnet):
- Kleep contract and KUSD stand-in token deployed; no upgrade path, no admin setters, no admin function that touches the oracle or moves reserved money. Admin/underwriter can only deposit and withdraw free (unreserved) money.
- 21/21 Rust tests pass, including all 13 specified break tests (one recent reading at $0.994 rejected; claims from the first 24 hours rejected; only 7 recent readings rejected) and the XLM demo test that verifies buying below floor plus every claim rule.
- Real testnet payouts and real rejections on the deployed contract (hashes in EVIDENCE.md).
- Live app at https://kleep-six.vercel.app: live Reflector prices vs floors, 10 reading dots/timestamps, free contract simulations for payout and healthy-policy rejection (`PriceHeld #6`), one-click testnet demo wallet (Friendbot + KUSD faucet), buying 1,000 KUSD XLM demo cover, and optional on-chain claim submission. No sign-up, no funded wallet.
- Keeper via GitHub Actions on a 10-minute cron (https://github.com/Charles-ace/kleep/blob/main/.github/workflows/keeper.yml): scans all policies, claims qualifying open real USDT/USDC policies, releases expired policies, tops up the XLM demo buffer to 16 active policies (never auto-claims demo), and maintains 2 healthy 100 KUSD USDC policies for the cheat card. Cron is best-effort and can be delayed by hours; claims remain permissionless.

What is demo / stand-in / placeholder (full table: REAL_VS_MOCKED.md):
- Reflector prices, contract rules and payouts: REAL testnet.
- KUSD (custom token with public faucet) and the testnet underwriter/keeper accounts: STAND-IN test dollars/testnet accounts, not real money.
- Fee rate 1% (100 bps): PLACEHOLDER, chosen to exercise the fee path.
- XLM demo market (market 3): DEMO. `is_demo = true` immutable flag sets floor above spot and skips the buy-time `AlreadyBelowFloor` and real-market `PriceShaky` checks only; stale-price, solvency, and all 7 on-chain claim rules are identical to real markets.

Unfinished / known limits:
- Freighter (or any wallet-extension) integration is NOT DONE. The app uses its own one-click browser-generated testnet wallet.
- Physical-phone testing is NOT DONE. Desktop and 390x844 mobile emulation were verified in Chromium; no physical phone was used.
- The UI wallet only buys XLM demo cover; real-market cover is not sold in the UI (the keeper buys USDC policies for the cheat card).
- A visitor's own demo policy cannot be claimed from the UI; "Try the payout" exercises a ripe keeper-owned policy.
- Because real USDT/USDC markets now wait 24 hours before the first eligible claim window, a freshly deployed USDC policy takes ~25 hours to become usable for the "Try to cheat" card.
- **A crash that is predicted more than a day ahead can still be bought into.** The 24-hour wait only delays claim eligibility; a healthy market can still be bought today.
- Testnet only. No audit, no mainnet, no real stablecoin integration, not financial advice.

Claims depend on roughly 21 hours of oracle price history (the 24-hour XLM demo term after its first eligible ticks; real markets use the same 10-tick rule over a 7-day term after their 24-hour wait), and a payout not claimed before the six-hour deadline is lost.

## Short pitch (if a short field is needed)

Kleep is parametric downside cover for stablecoins on Stellar testnet. Pick a market with an immutable floor; if Reflector prints below it for 8 of 10 five-minute ticks, anyone can trigger a claim that pays the full cover to the policy owner. Built with a Soroban contract (21/21 tests, 13 break tests, 24-hour real wait and `PriceShaky` buy guard), KUSD test dollar, Reflector-only oracle reads, an automated keeper, and a live app that shows a real payout simulation and a real `PriceHeld` rejection. Testnet only; Freighter and physical-phone testing are not done.
