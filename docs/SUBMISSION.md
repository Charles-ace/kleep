# DoraHacks submission — Kleep

Event: Stellar Hacks: Full Orbit
Deadline: 2026-12-29 20:00 UTC
Status: prepared, NOT SUBMITTED (waiting for user login + pre-submission sign-off)

## Fields

- **Project name:** Kleep
- **Tagline:** Parametric downside cover for stablecoins, on Stellar testnet.
- **Repository:** https://github.com/Charles-ace/kleep
- **Live app:** https://kleep-six.vercel.app
- **Demo video (v3, 97.5 s):** https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4 (H.264 MP4, 1280×800, 3,695,592 bytes, SHA-256 `e5dda8e8b385204a34f75ccb2f4ff44f0f9d7e0b17660acb7bd7c00942af2b15`; recorded live against v3 on 2026-12-25: plain-English landing and live markets, real per-visitor payout policy #13 tx `7559892a…61e9f4`, `PriceHeld` #6 on healthy USDC policy #1, and demo-wallet buy policy #24)
- **Kleep contract (testnet, v3, active):** `CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6`
- **KUSD stand-in token (testnet):** `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`
- **First real testnet payout tx (v3, per-visitor throwaway key):** `762ca176f072f076a3545baa4a5bed5285b0caec9a5dabe2f8788e36c364f992` (policy #14, owner `GBPSIFGFYHKDE3QXZGNSC7L5H2RYDXGFLZGKGBN3QVRKUX437VXQIQWL`, balance 990 → 1,990 KUSD, ledger 6416627)
- **Healthy USDC rejection evidence (v3):** real failed claim tx `be98854a660376f8bbf6410ab7998247bf136249d5b9e259dabd145c607ad0d3` (policy #1, window `1798190400`, 10/10 readings `$0.999687`–`$0.999705` at or above the `$0.98` floor, contract error `#6` `PriceHeld`, RPC status `FAILED`, ledger `6433969`, fee charged `5,603` stroops, no state change; [`evidence/v3-rejection-tx.json`](../evidence/v3-rejection-tx.json))
- **Historical first testnet payout tx (v2, labelled v2):** `ff00c97fca85ab6175ef7c08e10f4b6d5973c068bc1281dfa7670c691d0f6492`
- **License:** MIT

## Description (long)

Kleep is parametric downside cover for stablecoins on Stellar testnet.

A market fixes its asset, floor, fee, waiting time and term at creation and can never be changed. Kleep reads Reflector (the only oracle it uses). On a real USDT/USDC market, a buy requires a fresh newest price, spot at or above the floor, and all of the last ten readings at or above $0.995 (with at least 8 found); otherwise the buy rejects with `StalePrice` (#9), `AlreadyBelowFloor` (#8) or `PriceShaky` (#11). The buyer pays a fee and opens a policy whose first eligible claim window is after a 24-hour waiting time. A claim is permissionless and pays the full cover to the policy owner if and only if a finished, eligible 10-tick window (five-minute ticks) has at least 8 oracle readings and every found reading is strictly below the floor. One reading at or above the floor holds the payout. Missing readings do not count as breaches. Unclaimed cover returns to the pool after the six-hour claim deadline.

Three immutable markets are deployed on Stellar testnet (v3):
- USDT / floor $0.98 / 24-hour waiting / 8-day term (24h wait + 7 protected days) / REAL
- USDC / floor $0.98 / 24-hour waiting / 8-day term (24h wait + 7 protected days) / REAL
- XLM demo / floor $0.50 (well above spot) / next tick / 24-hour term / DEMO (exempt from the buy-time `AlreadyBelowFloor` and `PriceShaky` checks only; stale-price, solvency and all 7 claim rules are identical)

What works (verified on Stellar testnet):
- Kleep v3 contract and KUSD stand-in token deployed; same verified WASM as v2 (`845356f6…1383a`), immutable terms, no upgrade path, no admin setters, no admin function that touches the oracle or moves reserved money. Admin/underwriter can only deposit and withdraw free (unreserved) money.
- 21/21 Rust tests pass, including all 13 specified break tests (one recent reading at $0.994 rejected; claims from the first 24 hours rejected; only 7 recent readings rejected) and the XLM demo test that verifies buying below floor plus every claim rule. The v3 deployment reuses the exact v2 WASM; contract code is unchanged.
- Real testnet payout and rejection evidence on the deployed contract (v3 first per-visitor payout tx `762ca176…64f992`, policy #14, throwaway owner balance 990 → 1,990 KUSD; v3 healthy USDC `PriceHeld` rejection tx `be98854a660376f8bbf6410ab7998247bf136249d5b9e259dabd145c607ad0d3`, policy #1, 10/10 readings `$0.999687`–`$0.999705`, contract error #6, RPC status `FAILED`, ledger `6433969`, no state change; full hashes in EVIDENCE.md). v3 seeded 2 healthy USDC policies first so their 24-hour clock started, then 16 XLM demo policies owned by per-policy throwaway testnet keys derived with HMAC-SHA256 from a server-only `DEMO_KEY_MASTER`.
- Live app at https://kleep-six.vercel.app: live Reflector prices vs floors, 10 reading dots/timestamps, **Try the payout** hands a visitor a ripe XLM demo policy's throwaway owner key, signs and sends a real claim from the browser, and shows that account's KUSD balance rise plus the transaction hash; one claim per browser visitor; if none are left it says so and shows the read-only simulation; **Try to cheat** runs a free contract simulation that rejects a healthy USDC policy with `PriceHeld #6`; one-click testnet demo wallet (Friendbot + KUSD faucet) can buy 1,000 KUSD XLM demo cover. No sign-up, no extension, no funded wallet.
- Keeper via GitHub Actions on a 10-minute cron (https://github.com/Charles-ace/kleep/blob/main/.github/workflows/keeper.yml): scans all policies, claims qualifying open real USDT/USDC policies, releases expired policies, tops up the XLM demo buffer to 16 active policies (never auto-claims demo; new demo policies are owned by derived throwaway testnet keys funded with 2 XLM + 1,000 KUSD faucet), and maintains 2 healthy 100 KUSD USDC policies for the cheat card. Cron is best-effort and can be delayed by hours; claims remain permissionless.

What is demo / stand-in / placeholder (full table: REAL_VS_MOCKED.md):
- Reflector prices, contract rules and payouts: REAL testnet.
- KUSD (custom token with public faucet), the testnet underwriter/keeper accounts, and the per-policy throwaway demo owner accounts: STAND-IN test dollars/testnet accounts, not real money.
- Fee rate 1% (100 bps): PLACEHOLDER, chosen to exercise the fee path.
- XLM demo market (market 3): DEMO. `is_demo = true` immutable flag sets floor above spot and skips the buy-time `AlreadyBelowFloor` and real-market `PriceShaky` checks only; stale-price, solvency, and all 7 on-chain claim rules are identical to real markets.

Unfinished / known limits:
- Freighter (or any wallet-extension) integration is NOT DONE. The app uses its own one-click browser-generated testnet wallet.
- Physical-phone testing is NOT DONE. Desktop and 390x844 mobile emulation were verified in Chromium; no physical phone was used.
- The UI wallet only buys XLM demo cover; real-market cover is not sold in the UI (the keeper buys USDC policies for the cheat card).
- Per-visitor payout is one claim per browser, stored in `localStorage`; clearing site data lets the same browser claim another ripe policy. Only derived throwaway-key demo policies are handed out by **Try the payout**; a visitor's own demo-wallet policy must be claimed with the CLI, and the keeper never claims it.
- A freshly bought USDC policy takes ~25 hours (24-hour wait + 45-minute first window) before it is usable for the "Try to cheat" card.
- **A crash that is predicted more than a day ahead can still be bought into.** The 24-hour wait only delays claim eligibility; a healthy market can still be bought today, and the real-market term is 8 days (24h wait + 7 protected days).
- Testnet only. No audit, no mainnet, no real stablecoin integration, not financial advice.
- DoraHacks submission is NOT DONE.

Claims depend on roughly 21 hours of oracle price history (the 24-hour XLM demo term after its first eligible ticks; real markets use the same 10-tick rule over an 8-day term after their 24-hour wait), and a payout not claimed before the six-hour deadline is lost.

## Short pitch (if a short field is needed)

Kleep is parametric downside cover for stablecoins on Stellar testnet. Pick a market with an immutable floor; if Reflector prints below it for 8 of 10 five-minute ticks, anyone can trigger a claim that pays the full cover to the policy owner. Built with a Soroban contract (21/21 tests, 13 break tests, 24-hour real wait, 8-day real term and `PriceShaky` buy guard), KUSD test dollar, Reflector-only oracle reads, an automated keeper, and a live app where "Try the payout" hands you a ripe demo policy's throwaway key so you send a real claim and watch the balance rise, while "Try to cheat" shows a real `PriceHeld` rejection. Testnet only; the 97-second v3 demo video is linked above, while Freighter integration and physical-phone testing are not done.
