# Kleep — EVIDENCE

Only real, executed outputs are recorded here. Anything not yet run is marked **NOT DONE** at the bottom. All network activity is on **Stellar testnet**. Dates are UTC.

## 1. Gate 0 (ledger/contract checks before any payout)

- Kleep contract ID: `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH`
- Deployed WASM size: `13,740` bytes; SHA-256: `5c8fbd9356d162931e1c078bd0822a1163f9290f0c95203e4360e4c53ba7571b`
- Upload tx: `816aaab9ee51a4860f5c044496da22aadb3a1681d5b698af2fcf313af4a83a87`
- Deploy tx: `b6b5cf4c285c589b167428273b605b6e39c91d8d23e2106f73dd2ec2532a0f72`
- Live read probes (10 calls, Reflector oracle `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`):
  - XLM probe tx `13b64a5399cbb3971dfa6551df3e7f7223bdfe9bfb0f21982e8872284e4467cf` — CPU `7,728,079` instructions, `12` reads, fee `9,456`
  - USDT probe tx `1228b81251dbdf384c0b0345c1ab843013fdf46db6fb8bc52bae3923dc2bca42` — CPU `7,582,907` instructions, `13` reads, fee `9,535`
  - USDC probe tx `4bf65dc10392acad21854241f173ea42654177687ef615f14d9ae2564375aa9b` — CPU `7,648,427` instructions, `13` reads, fee `9,555`
- Reflector missing-tick and pre-purchase-tick behaviour was probed live before payout: missing DAI tick `0b79ae46…` and present DAI tick `d85be968…`; old XLM window `1999b1fd…` and old tick `342e0a10…` returned null proofs. Raw probe files: `gate0/work` in the operator's temporary build area.
- Gate 0 output was reported to the product owner before moving on.

## 2. KUSD stand-in token deployment

- Contract ID: `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`
- WASM SHA-256: `6b51a73d1594b4cd004c30a3568ca1b5a014f614d7fc4d365de2805633fecfa1`
- Upload tx: `f101c70deeb3661210c7cb0b4dd149353c7976446c66ebacb485688fd424c045`
- Deploy tx: `be8e85087a5fa9d9fa7926dc89b3279ad5d2d8ff594b22dfb1ab7847ed3fc331`
- Token unit test: `1 passed`.

## 3. Production Kleep deployment (the contract used by the app)

- Contract ID: `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH`
- WASM SHA-256: `cd86aacb2c45e2289d14479346f469b56d9bcef347689eb8f05c5d2c8cc3744d`
- Upload tx: `ccf349769dd11fda4f9237090a092f2fd6cb6fee42131b191bec389b3dc44a08`
- Deploy tx: `830535437d6db5529a432a7b4213323891ed05a20a6fd776f50af3d75c7d93f8`
- Constructor: admin, token (`KUSD`), oracle (`Reflector`), stored once. No setters. No upgrade path in the contract.
- Markets created (all immutable):
  - Market 1 `USDT`: floor `$0.98` (`98_000_000_000_000`), fee `100 bps`, waiting `1 hour`, length `7 days`, `is_demo = false`
  - Market 2 `USDC`: floor `$0.98`, fee `100 bps`, waiting `1 hour`, length `7 days`, `is_demo = false`
  - Market 3 `XLM`: floor `$0.50` (`50_000_000_000_000`), fee `100 bps`, waiting `next tick` (`0 s`), length `24 hours`, `is_demo = true`
- Keeper identity: `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L`. Secret held only in the operator's local Stellar CLI config and (later) GitHub Actions secret.

## 4. Contract test suite — 18/18 passing

Command: `cargo test --release` inside WSL Ubuntu-22.04 for `contracts/kleep` (Rust 1.100.1, Soroban SDK 30.1.0). Raw output:

```text
running 18 tests
test test::test_1_buy_while_below_floor_is_rejected ... ok
test test::test_10_healthy_usdc_policy_cannot_be_claimed ... ok
test test::test_3_seven_readings_is_rejected ... ok
test test::test_2_claim_with_pre_purchase_prices_is_rejected ... ok
test test::test_4_one_reading_above_floor_is_rejected ... ok
test test::test_6_release_before_deadline_is_rejected ... ok
test test::test_5_claim_twice_second_is_rejected ... ok
test test::test_7_withdraw_cannot_touch_reserved_money ... ok
test test::test_deposit_and_withdraw_require_underwriter_auth ... ok
test test::test_9_two_policies_cannot_reserve_same_money ... ok
test test::test_8_misaligned_and_future_windows_are_rejected ... ok
test test::test_claim_after_deadline_is_closed ... ok
test test::test_release_after_deadline_returns_cover_to_free_pool ... ok
test test::test_equality_with_floor_is_not_below ... ok
test test::test_stale_price_is_rejected_on_buy ... ok
test test::test_eight_readings_all_below_floor_pays ... ok
test test::test_view_helpers_and_market_fixed_terms ... ok
test test::test_xlm_demo_buys_below_floor_and_enforces_all_payout_rules ... ok

test result: ok. 18 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.86s
```

All ten break tests (1–10) plus payout-with-8-readings, floor-equality, stale price, deadline/early release, double claim, auth, view helpers, and the XLM demo rules test are included. The stub oracle is confined to `#[cfg(test)]`; the deployed WASM is built without it.

## 5. Seeding (all testnet KUSD)

- Minted `10,000,000,000,000` KUSD base units (1,000,000 KUSD) to the admin.
- Underwriter deposits: market 1 `500,000,000,000`; market 2 `500,000,000,000`; market 3 `1,000,000,000,000`.
- Admin KUSD balance after deposits: `8,000,000,000,000` base units.

## 6. Policies and the first real demo payout

Policies 1–2 were bought before the keeper existed:

- **Policy 1** — XLM demo, owner = admin/underwriter, cover `10,000,000,000` base units (1,000 KUSD), bought at `1797971837`; buy tx `5187dfaa5c40f0d9db0db1609f82907fb342f99490750372cf4c62ace9cb8f2c`.
- **Policy 2** — USDC real, cover `1,000,000,000` base units (100 KUSD), fee `10,000,000`, bought at `1797971867`, `eligible_from = 1797975600`, `ends_at = 1798576667`, `claim_deadline = 1798598267`; buy tx `4bfb9fd41600343adbe4bb2ca88194f6216ef5ed4d1c676d16285ae4d9881058`.

**First live payout — reported to the product owner**

- Policy 1, window `1797972000` (10 ticks, 5 minutes apart). All 10 readings found, prices `$0.11292`–`$0.11450`, every one strictly below the `$0.50` demo floor.
- Permissionless `claim(1, 1797972000)` sent from the keeper/admin CLI. Tx: `e0318eaaf176f48b07ccdafb8adec1fd3edb40f82e65e1f3f1816baa9590aad9`.
- Result: `"10000000000"` base units paid to the policy owner (admin); owner KUSD balance `8,390,000,000` → `18,390,000,000`; policy 1 became `Paid`, `paid_at = 1797984707`, `claimed_window = 1797972000`.
- Market 3 reserved pool `160,000,000,000` → `150,000,000,000`; free unchanged. Pool after: market 1 free `500,000,000,000`, reserved `0`; market 2 free `499,010,000,000`, reserved `1,000,000,000`; market 3 free `841,600,000,000`, reserved `150,000,000,000`.
- CLI log: `first_payout_claim.log` (operator temp area). Explorer: https://stellar.expert/explorer/testnet/tx/e0318eaaf176f48b07ccdafb8adec1fd3edb40f82e65e1f3f1816baa9590aad9

## 7. Real rejection evidence — healthy USDC policy cannot be claimed

- Policy 2, window `1797981900`: 10/10 readings found, prices `$0.9997`–`$0.9999`, all at or above the `$0.98` floor.
- `stellar contract invoke --send=no … claim --policy_id 2 --window_start 1797981900` (simulation only; no transaction sent, no state change):

```text
❌ error: transaction simulation failed: HostError: Error(Contract, #6)
Error(Contract, #6): escalating Ok(ScErrorType::Contract) frame-exit to Err
```

`Error(Contract, #6)` is `PriceHeld`. Later simulations from the app returned the same `PriceHeld (#6)` for supported windows.

## 8. Keeper

Script: `scripts/keeper.mjs`; workflow `.github/workflows/keeper.yml` (`*/10 * * * *` + `workflow_dispatch`), Node 24, `KEEPER_SECRET` secret.

Local runs before pushing:

- `keeper_once.log` (2026-12-22T20:43Z): policies 3–11 bought (nine demo policies, 1,000 KUSD cover each; policies 3–11; e.g. policy 3 tx `69ffd03dd7a8783e36fb18ba9488967f6045a36c9ed7c65b749f0cc08a60f777`).
- `keeper_once_2.log` (2026-12-22T20:45Z): policies 12–17 bought, giving 15 active demo policies after policy 1's payout.
- `keeper_once_3.log` (2026-12-23T00:35Z): after a UI test bought policy 18, the keeper reported `active 16, ripe 15` (no demo buy needed), `real_cheat_status fresh 1, target 2`, and bought healthy USDC policy **19** (100 KUSD cover): tx `2cdc6f6c4568dedf08a3f36a566a762f5789259d0b3b24522d3bbb071b25d414`. This keeps a fresh healthy USDC policy available for the "Try to cheat" card.
- No keeper log contains a demo claim; the script only calls `claim` inside the real-market branch.

GitHub Actions verification: manual `workflow_dispatch` run **51210638974** (2026-12-23T00:40:50Z) finished **success** (https://github.com/Charles-ace/kleep/actions/runs/51210638974). Its job log shows: `run_start` ledger 6392562, `now 1797986467`, `policies 19`; `demo_status active 16, ripe 15, target 16, min_ripe 5`; `real_cheat_status fresh 2, target 2, fresh_window_s 14400`; `run_done`. The keeper performed no demo claim. `KEEPER_SECRET` was set with `gh secret set` directly from the local Stellar CLI keystore and was never written to the repo.

## 9. App verification (local, before deployment)

- `npm run build` completed successfully (Next.js 16.5.3, Turbopack), static `/` and `/app`, dynamic API routes.
- `node scripts/check-backend.mjs` against live chain (server-side, before UI): `getLivePrices` ~2.99 s, `getAppState` ~3.27 s; 3 markets; demo active `15`, ripe `15`, payout policy `#3`, cheat policy `#2`; `simulateClaim(2) → PriceHeld (#6)`; `simulateClaim(3) → 10000000000`.
- Headless Chromium (Playwright, desktop 1440×900) against `next start`:
  - `/` loaded HTTP 200, title `Kleep — Sleep through the depeg`, no console errors/warnings; live cards rendered after `/api/prices`.
  - `/app` loaded HTTP 200; market cards rendered live (`USDT $0.9988`, `USDC $0.9998`, `XLM $0.1147` against floors `$0.98`/`$0.98`/`$0.50`).
  - Clicked **Run payout check** → `CONTRACT ANSWER · SIMULATION — PAY 1,000 KUSD … claim(policy #3, window 1797983100) → 10000000000` (10 reading cells shown, 9 found / 1 missing at the time).
  - Clicked **Try to cheat** → `CONTRACT ANSWER · SIMULATION — REJECTED · PriceHeld (#6) … claim(policy #2, window 1797983100) → HostError: Error(Contract, #6)`.
  - **Create demo wallet** → generated keypair `GDK2…CDOV`, Friendbot + faucet → balance `1,000 KUSD`; **Buy 1,000 KUSD XLM demo cover** → tx banner `Cover bought on the XLM demo market · policy #18`, hash shown as `153c29b7…578567`; balance `990 KUSD`; policy `#18 · XLM DEMO OPEN · 1,000 KUSD cover`, first window `00:35 UTC`. No inline errors, no console errors.
  - At 390×844 mobile emulation: landing and `/app` had `scrollWidth == clientWidth == 390` and no elements overflowing the viewport; no console errors. Screenshots saved locally (`kleep/shots`).

## 10. Deployment and live checks

- Public repo: https://github.com/Charles-ace/kleep (MIT). Initial commit `3f70ab058e26f6349f00f75d3d411702f84d9a96` pushed to `main`; documentation placeholders were filled in a follow-up commit.
- Secret scan: staged/tracked files were scanned for Stellar secret seeds (`S…` 56-char), GitHub/OpenAI-style tokens, private-key headers and inline `KEEPER_SECRET` assignments — **none found**. `KEEPER_SECRET` exists only in the local Stellar CLI keystore and the GitHub Actions secret named `KEEPER_SECRET`. Vercel CLI's temporary `.env.local` (OIDC token) was deleted and `.env*`/`.vercel` are ignored.
- Vercel production URL: **https://kleep-six.vercel.app** (project `kleep`, Node 26.x runtime on Vercel, Next.js 16.5.3 build; alias `kleep-six.vercel.app` → deployment `kleep-h4uvz6toq-akpancharlze01-3992s-projects.vercel.app`). The first accidental deploy to a project named `repo` (`repo-blush-theta.vercel.app`) is unused and not referenced anywhere.
- Live verification (fresh headless Chromium context, no cookies/storage, against https://kleep-six.vercel.app on 2026-12-23):
  - `/` returned HTTP 200 and rendered live USDT/USDC/XLM cards (e.g. `USDT $0.9989`, `USDC $0.9998`, `XLM $0.1145`, floors `$0.98`/`$0.98`/`$0.50`).
  - `/app` loaded; **Run payout check** → `PAY 1,000 KUSD`, 10/10 readings found below `$0.50`: `claim(policy #3, window 1797983700) → 10000000000`.
  - **Try to cheat** → `REJECTED · PriceHeld (#6)`: `claim(policy #2, window 1797983700) → HostError: Error(Contract, #6)`.
  - **Create demo wallet** → generated `GDMW…U62U`, Friendbot + faucet → `1,000 KUSD`; **Buy 1,000 KUSD XLM demo cover** → policy **#20**, tx `ec4baaf5…5da525`; balance `990 KUSD`; shown under "Your policies" as `#20 · XLM DEMO OPEN · 1,000 KUSD cover`. No inline errors, no console errors/warnings.
  - Mobile viewport emulation 390×844 on the live URL: `/` and `/app` both `scrollWidth == clientWidth == 390`, zero elements overflowing the viewport, no console errors.
- Demo video: https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4 (also on the release page https://github.com/Charles-ace/kleep/releases/tag/demo-video). 87.5 s, 1280×800, H.264 MP4, 3.5 MB. Recorded against the live Vercel URL on 2026-12-23 in one fresh browser session. It shows, in order: landing page and live prices; "Try the payout" simulation (10/10 found, PAY 1,000 KUSD for policy #3, window 1797984000); "Try to cheat" rejection (`PriceHeld (#6)` for USDC policy #2); demo wallet creation + faucet (1,000 KUSD); buying XLM demo cover → policy **#21**, tx `3e4fbc2b…3b931e`, balance 990 KUSD; and a real on-chain claim sent from the browser wallet:
  - **Second live payout (browser-originated):** tx `20f87807661971613ad1680738d4a21ab1a38842140c1951fd74c2484b86d824`, ledger `6392631`, `2026-12-23 00:46:52 UTC`, source account `GASG4EOC3ZT3QTL3TLEVNIYR7QFLVGXM6GEHEVLLU4K2TFJI7WZ5SIW` (the throwaway demo wallet; its secret was session-scoped and is discarded). Claimed policy #3, window `1797983700`; the contract paid `1,000 KUSD` (10,000,000,000 base units) to the **policy owner**, which for policy #3 is the keeper account, not the demo wallet — the UI says so next to the button. `https://stellar.expert/explorer/testnet/tx/20f87807661971613ad1680738d4a21ab1a38842140c1951fd74c2484b86d824`
  - After the video run, a fresh state read (ledger `6392681`, close time `1797987062`) returned: demo active `17`, ripe `14` (replacement policies were still ripening), payout card policy `#4`, cheat card policy `#2`; pools: market 1 free `500,000,000,000` reserved `0`; market 2 free `498,020,000,000` reserved `2,000,000,000`; market 3 free `811,900,000,000` reserved `170,000,000,000`.
- Cron footnote: __CRON_STATUS__

## 11. NOT DONE / limitations

- **Freighter / wallet-extension integration — NOT DONE.** The app uses its own one-click browser-generated testnet wallet; Freighter was optional in the brief.
- **Physical phone testing — NOT DONE.** Mobile layout was verified only with Chromium mobile emulation (390×844, mobile user agent + touch) on localhost and on the live URL, not on a physical device.
- **Buying real-market cover from the UI — NOT DONE.** The app's wallet only buys XLM demo cover; real markets are exercised by the keeper and by simulations of the existing real USDC policy.
- **Claiming a visitor-owned demo policy from the UI — NOT DONE.** The "Try the payout" card exercises a ripe keeper-owned policy; a visitor's own bought policy stays Open until claimed via CLI or until it becomes the oldest ripe card.
- **Mainnet, audit, real stablecoin integration — NOT DONE** (out of scope; testnet only).
- **Sustained 24/7 keeper uptime is not proven.** GitHub Actions cron is best-effort and may be delayed; claims remain permissionless if it lags.
