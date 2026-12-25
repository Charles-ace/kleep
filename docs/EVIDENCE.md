# Kleep — EVIDENCE

Only real, executed outputs are recorded here. Anything not yet run is marked **NOT DONE** at the bottom. All network activity is on **Stellar testnet**. Dates are UTC.

## 1. Gate 0 (ledger/contract checks before any payout)

Before the product was deployed, a separate probe-only contract (`floorline-gate0`) was used to verify live Reflector reads on testnet. It is **not** the production Kleep contract.

- Gate 0 probe contract ID: `CBTHRCWMJZ3HRLRDOODXMQY5MLUMMFTDTFTYX6ILUVPVPDTBKHH3BREU`
- Probe WASM size: `13,740` bytes; SHA-256: `5c8fbd9356d162931e1c078bd0822a1163f9290f0c95203e4360e4c53ba7571b`
- Upload tx: `816aaab9ee51a4860f5c044496da22aadb3a1681d5b698af2fcf313af4a83a87` (WASM upload, ledger 6383062)
- Deploy tx: `b6b5cf4c285c589b167428273b605b6e39c91d8d23e2106f73dd2ec2532a0f72` (ledger 6383063)
- Live 10-tick window probes against Reflector oracle `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` for window `1797936000`:
  - XLM probe tx `13b64a5399cbb3971dfa6551df3e7f7223bdfe9bfb0f21982e8872284e4467cf` — 10 calls, 10 found / 0 missing, CPU `7,728,079` instructions, fee `9,456` stroops
  - USDT probe tx `1228b81251dbdf384c0b0345c1ab843013fdf46db6fb8bc52bae3923dc2bca42` — 10 calls, 10 found / 0 missing, CPU `7,582,907` instructions, fee `9,535` stroops
  - USDC probe tx `4bf65dc10392acad21854241f173ea42654177687ef615f14d9ae2564375aa9b` — 10 calls, 10 found / 0 missing, CPU `7,648,427` instructions, fee `9,555` stroops
- Missing-tick, stale and pre-purchase behaviour probed live through the same contract:
  - `dai_missing_tick` tx `0b79ae461d511f190780edf78169e824e939384db04416c211062660605ed7b3` returned `null`.
  - `dai_present_tick` tx `d85be96847f7d7e53b60444c51f33b13eab86d090ef3fc24dff8503c4caacbfe` returned `{ price: "99975000024270", timestamp: 1797938700 }`.
  - `old_xlm_window` tx `1999b1fd174522289c394f2ad1f5893d5a2de47b9305091296e08443839b0571` (window `1797763200`) returned 0 found / 10 missing.
  - `xlm_old_tick` tx `342e0a109b86a0c408362205f46f60176637b14710782c2d5f4811f628db6071` returned `null`.
- Gate 0 output was reported to the product owner before moving on.

## 2. KUSD stand-in token deployment

- Contract ID: `CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`
- WASM SHA-256: `6b51a73d1594b4cd004c30a3568ca1b5a014f614d7fc4d365de2805633fecfa1`
- Upload tx: `f101c70deeb3661210c7cb0b4dd149353c7976446c66ebacb485688fd424c045`
- Deploy tx: `be8e85087a5fa9d9fa7926dc89b3279ad5d2d8ff594b22dfb1ab7847ed3fc331`
- Token unit test: `1 passed`.

## 3. Production Kleep v1 (superseded by v2; historical only)

- Contract ID: `CCX6XYME3Y6IASUJIQ5FHNB6EBL2C2TVKC62256BVFQIPPALCE2YEAMH`
- WASM SHA-256: `cd86aacb2c45e2289d14479346f469b56d9bcef347689eb8f05c5d2c8cc3744d`
- Upload tx: `ccf349769dd11fda4f9237090a092f2fd6cb6fee42131b191bec389b3dc44a08`
- Deploy tx: `830535437d6db5529a432a7b4213323891ed05a20a6fd776f50af3d75c7d93f8`
- Constructor: admin, token (`KUSD`), oracle (`Reflector`), stored once. No setters. No upgrade path in the contract.
- Markets created (all immutable; v1 terms: 1-hour real wait, no `PriceShaky`):
  - Market 1 `USDT`: floor `$0.98` (`98_000_000_000_000`), fee `100 bps`, waiting `1 hour`, length `7 days`, `is_demo = false`
  - Market 2 `USDC`: floor `$0.98`, fee `100 bps`, waiting `1 hour`, length `7 days`, `is_demo = false`
  - Market 3 `XLM`: floor `$0.50` (`50_000_000_000_000`), fee `100 bps`, waiting `next tick` (`0 s`), length `24 hours`, `is_demo = true`
- Keeper identity: `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L`. Secret held only in the operator's local Stellar CLI config and (later) GitHub Actions secret.

### 3b. Production Kleep v2 — historical contract (24-hour real wait + `PriceShaky` #11; 7-day real term)

Deployed 2026-12-23 UTC after explicit user approval to replace the live contract. Superseded by v3 on 2026-12-24 after v3 had a confirmed payout and rejection; left untouched on-chain. Same admin, KUSD token and Reflector oracle; no upgrade path, no admin setter for the oracle, no admin path that moves reserved money.

- Contract ID: `CBRNC6QDSJDQ7BK2GVQRXEPHPBUZ2GRWQLCDMH7HLARHPYHG7QUDY4TU`
- WASM size: `38,036` bytes; SHA-256: `845356f6b37b7e6057efc4b164283ff1eedbc31e03ee579465164035c201383a`
- WASM upload tx: `62219bf86defd20a6beb4c04fd328ccd5b2d9fe8d5d5333a51ebb209ea1aefca`
- Deploy tx: `c825f9769eb7a9b59e6928ee9faa2be58d7d5f2b787a49c31c013995afc87816`
- Constructor: `admin = GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A`, `token = CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`, `oracle = CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`.
- Immutable markets created on-chain (verified with `get_market`):
  - Market 1 `USDT`: floor `$0.98` (`98_000_000_000_000`), fee `100 bps`, waiting `86_400 s` (24 hours), cover length `604_800 s` (7 days), `is_demo = false`; create tx `088c1aaa3870a59e7667b0eda6862b83e4a8f7c58e4ab267722b521c83d4ac07`
  - Market 2 `USDC`: floor `$0.98`, fee `100 bps`, waiting `86_400 s`, cover length `604_800 s`, `is_demo = false`; create tx `3db4622c14462a8fbc1f9a789e4bc36d5b1d97440bae7dd212b37237723ce0e9`
  - Market 3 `XLM`: floor `$0.50` (`50_000_000_000_000`), fee `100 bps`, waiting `0 s` (next tick), cover length `86_400 s`, `is_demo = true`; create tx `ec40dd73c67e8a69900186888832d72e4aa78eaadd7d5067e918a8f52efcb838`
- Pool seeding (underwriter deposits of testnet KUSD): market 1 `500,000,000,000` (tx `dfb873e92c10adfd6dfdffb8045815412633d39ca910a5c293923b618f7a5e22`), market 2 `500,000,000,000` (tx `b8db70b91e5e579e91e05378f0c53c0299fcf2b1c76d0619050c340a143e84f9`), market 3 `1,000,000,000,000` (tx `560ad877810bc4c3aa2a35999ab3f1675e4895a37e0422f53e5b55a84fb5b012`).
- Live `get_pool` immediately after seeding: market 1 free `500,000,000,000` reserved `0`; market 2 free `500,000,000,000` reserved `0`; market 3 free `1,000,000,000,000` reserved `0`.

## 4. Contract test suite (updated 24h + `PriceShaky` spec) — 21/21 passing

Command: `cargo test --release` inside WSL Ubuntu-22.04 for `packages/contracts/kleep` (Rust 1.100.1, Soroban SDK 30.1.0). Raw output:

```text
running 21 tests
test test::test_13_buy_with_only_7_recent_readings_is_rejected ... ok
test test::test_11_buy_with_one_recent_reading_below_995_is_rejected ... ok
test test::test_10_healthy_usdc_policy_cannot_be_claimed ... ok
test test::test_12_claim_using_first_24_hours_is_rejected has been running for over 60 seconds
test test::test_12_claim_using_first_24_hours_is_rejected ... ok
test test::test_1_buy_while_below_floor_is_rejected ... ok
test test::test_2_claim_with_pre_purchase_prices_is_rejected has been running for over 60 seconds
test test::test_3_seven_readings_is_rejected has been running for over 60 seconds
test test::test_2_claim_with_pre_purchase_prices_is_rejected ... ok
test test::test_3_seven_readings_is_rejected ... ok
test test::test_4_one_reading_above_floor_is_rejected has been running for over 60 seconds
test test::test_4_one_reading_above_floor_is_rejected ... ok
test test::test_5_claim_twice_second_is_rejected has been running for over 60 seconds
test test::test_5_claim_twice_second_is_rejected ... ok
test test::test_6_release_before_deadline_is_rejected has been running for over 60 seconds
test test::test_7_withdraw_cannot_touch_reserved_money has been running for over 60 seconds
test test::test_6_release_before_deadline_is_rejected ... ok
test test::test_8_misaligned_and_future_windows_are_rejected has been running for over 60 seconds
test test::test_7_withdraw_cannot_touch_reserved_money ... ok
test test::test_9_two_policies_cannot_reserve_same_money has been running for over 60 seconds
test test::test_deposit_and_withdraw_require_underwriter_auth ... ok
test test::test_8_misaligned_and_future_windows_are_rejected ... ok
test test::test_9_two_policies_cannot_reserve_same_money ... ok
test test::test_claim_after_deadline_is_closed has been running for over 60 seconds
test test::test_claim_after_deadline_is_closed ... ok
test test::test_eight_readings_all_below_floor_pays ... ok
test test::test_release_after_deadline_returns_cover_to_free_pool ... ok
test test::test_equality_with_floor_is_not_below ... ok
test test::test_stale_price_is_rejected_on_buy ... ok
test test::test_view_helpers_and_market_fixed_terms ... ok
test test::test_xlm_demo_buys_below_floor_and_enforces_all_payout_rules ... ok

test result: ok. 21 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 280.50s
```

All 13 break tests (1–10 plus 11: one recent reading at `$0.994` rejected; 12: claim window in the first 24 hours rejected; 13: only 7 recent readings rejected), plus payout-with-8-readings, floor-equality, stale price, deadline/early release, double claim, auth, view helpers, and the XLM demo rules test. The stub oracle is confined to `#[cfg(test)]`; the deployed WASM is built without it.

## 5. Seeding (v1 contract; testnet KUSD)

- Minted `10,000,000,000,000` KUSD base units (1,000,000 KUSD) to the admin.
- Underwriter deposits: market 1 `500,000,000,000`; market 2 `500,000,000,000`; market 3 `1,000,000,000,000`.
- Admin KUSD balance after deposits: `8,000,000,000,000` base units.

## 6. Policies and the first real demo payout (v1 contract)

Policies 1–2 were bought before the keeper existed:

- **Policy 1** — XLM demo, owner = admin/underwriter, cover `10,000,000,000` base units (1,000 KUSD), bought at `1797971837`; buy tx `5187dfaa5c40f0d9db0db1609f82907fb342f99490750372cf4c62ace9cb8f2c`.
- **Policy 2** — USDC real, cover `1,000,000,000` base units (100 KUSD), fee `10,000,000`, bought at `1797971867`, `eligible_from = 1797975600`, `ends_at = 1798576667`, `claim_deadline = 1798598267`; buy tx `4bfb9fd41600343adbe4bb2ca88194f6216ef5ed4d1c676d16285ae4d9881058`.

**First live payout — reported to the product owner**

- Policy 1, window `1797972000` (10 ticks, 5 minutes apart). All 10 readings found, prices `$0.11292`–`$0.11450`, every one strictly below the `$0.50` demo floor.
- Permissionless `claim(1, 1797972000)` sent from the keeper/admin CLI. Tx: `e0318eaaf176f48b07ccdafb8adec1fd3edb40f82e65e1f3f1816baa9590aad9`.
- Result: `"10000000000"` base units paid to the policy owner (admin); owner KUSD balance `8,390,000,000` → `18,390,000,000`; policy 1 became `Paid`, `paid_at = 1797984707`, `claimed_window = 1797972000`.
- Market 3 reserved pool `160,000,000,000` → `150,000,000,000`; free unchanged. Pool after: market 1 free `500,000,000,000`, reserved `0`; market 2 free `499,010,000,000`, reserved `1,000,000,000`; market 3 free `841,600,000,000`, reserved `150,000,000,000`.
- CLI log: `first_payout_claim.log` (operator temp area). Explorer: https://stellar.expert/explorer/testnet/tx/e0318eaaf176f48b07ccdafb8adec1fd3edb40f82e65e1f3f1816baa9590aad9

## 7. Real rejection evidence — healthy USDC policy cannot be claimed (v1 contract)

- Policy 2, window `1797981900`: 10/10 readings found, prices `$0.9997`–`$0.9999`, all at or above the `$0.98` floor.
- `stellar contract invoke --send=no … claim --policy_id 2 --window_start 1797981900` (simulation only; no transaction sent, no state change):

```text
❌ error: transaction simulation failed: HostError: Error(Contract, #6)
Error(Contract, #6): escalating Ok(ScErrorType::Contract) frame-exit to Err
```

`Error(Contract, #6)` is `PriceHeld`. Later simulations from the app returned the same `PriceHeld (#6)` for supported windows.

## 8. Keeper (v1 contract and GitHub Actions)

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

- Public repo: https://github.com/Charles-ace/kleep (MIT). Public visibility, default branch `main`, MIT license detected by GitHub. Commits: `3f70ab058e26f6349f00f75d3d411702f84d9a96` (initial code), `cde98d9` (live URL, demo video, verification evidence), plus the final evidence commit containing this file.
- Secret scan: staged/tracked files were scanned for Stellar secret seeds (`S…` 56-char), GitHub/OpenAI-style tokens, private-key headers and inline `KEEPER_SECRET` assignments — **none found**. `KEEPER_SECRET` exists only in the local Stellar CLI keystore and the GitHub Actions secret named `KEEPER_SECRET`. Vercel CLI's temporary `.env.local` (OIDC token) was deleted and `.env*`/`.vercel` are ignored.
- Vercel production URL: **https://kleep-six.vercel.app** (project `kleep`, Node 26.x runtime on Vercel, Next.js 16.5.3 build; alias `kleep-six.vercel.app` → deployment `kleep-h4uvz6toq-akpancharlze01-3992s-projects.vercel.app`). The first accidental deploy to a project named `repo` (`repo-blush-theta.vercel.app`) is unused and not referenced anywhere.
- Live verification (fresh headless Chromium context, no cookies/storage, against https://kleep-six.vercel.app on 2026-12-23):
  - `/` returned HTTP 200 and rendered live USDT/USDC/XLM cards (e.g. `USDT $0.9989`, `USDC $0.9998`, `XLM $0.1145`, floors `$0.98`/`$0.98`/`$0.50`).
  - `/app` loaded; **Run payout check** → `PAY 1,000 KUSD`, 10/10 readings found below `$0.50`: `claim(policy #3, window 1797983700) → 10000000000`.
  - **Try to cheat** → `REJECTED · PriceHeld (#6)`: `claim(policy #2, window 1797983700) → HostError: Error(Contract, #6)`.
  - **Create demo wallet** → generated `GDMW…U62U`, Friendbot + faucet → `1,000 KUSD`; **Buy 1,000 KUSD XLM demo cover** → policy **#20**, tx `ec4baaf5…5da525`; balance `990 KUSD`; shown under "Your policies" as `#20 · XLM DEMO OPEN · 1,000 KUSD cover`. No inline errors, no console errors/warnings.
  - Mobile viewport emulation 390×844 on the live URL: `/` and `/app` both `scrollWidth == clientWidth == 390`, zero elements overflowing the viewport, no console errors.
- Demo video at the time (**v1 recording — the release asset `kleep-demo.mp4` was later replaced by the v3 recording in 10c**): https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4 (release page https://github.com/Charles-ace/kleep/releases/tag/demo-video). 87.5 s, 1280×800, H.264 MP4, 3,516,852 bytes, SHA-256 `e2e4fb59b4abd74ccd67b0b25e3d731ada404943bf5821a6ffdcbc94444e8062`, asset content type `video/mp4`. Recorded against the live Vercel URL on 2026-12-23 in one fresh browser session. It shows, in order: landing page and live prices; "Try the payout" simulation (10/10 found, PAY 1,000 KUSD for policy #3, window 1797984000); "Try to cheat" rejection (`PriceHeld (#6)` for USDC policy #2); demo wallet creation + faucet (1,000 KUSD); buying XLM demo cover → policy **#21**, tx `3e4fbc2b…3b931e`, balance 990 KUSD; and a real on-chain claim sent from the browser wallet:
  - **Second live payout (browser-originated):** tx `20f87807661971613ad1680738d4a21ab1a38842140c1951fd74c2484b86d824`, ledger `6392631`, `2026-12-23 00:46:52 UTC`, source account `GASG4EOC3ZT3QTL3TLEVNIYR7QFLVGXM6GEHEVLLU4K2TFJI7WZ5SIW` (the throwaway demo wallet; its secret was session-scoped and is discarded). Claimed policy #3, window `1797983700`; the contract paid `1,000 KUSD` (10,000,000,000 base units) to the **policy owner**, which for policy #3 is the keeper account, not the demo wallet — the UI says so next to the button. `https://stellar.expert/explorer/testnet/tx/20f87807661971613ad1680738d4a21ab1a38842140c1951fd74c2484b86d824`
  - After the video run, a fresh state read (ledger `6392681`, close time `1797987062`) returned: demo active `17`, ripe `14` (replacement policies were still ripening), payout card policy `#4`, cheat card policy `#2`; pools: market 1 free `500,000,000,000` reserved `0`; market 2 free `498,020,000,000` reserved `2,000,000,000`; market 3 free `811,900,000,000` reserved `170,000,000,000`.
- Clean-clone check of the public repo (`git clone --depth 1 https://github.com/Charles-ace/kleep.git` at `cde98d9`, in a fresh directory): `npm ci --no-audit --no-fund` installed 66 packages; `npm run build` completed (Next.js 16.5.3, static `/` and `/app`, dynamic API routes); `npm start -- -p 3133` ran the documented one-command `next build && next start` and served `http://localhost:3133/` with HTTP 200 (49,629 bytes). The server was stopped afterwards.
- Scheduled `schedule` runs observed on the v1 contract: **51267237323** (2026-12-23T06:35:09Z, success; `demo_status active 17, ripe 17`, `real_cheat_status fresh 2`, `run_done`, no demo claim) and **51353386241** (2026-12-23T14:15:06Z, success; `demo_status active 17, ripe 17`, `real_cheat_status fresh 2`, `run_done`, no demo claim). GitHub Actions cron is best-effort and can be delayed by hours; between 00:40Z and 14:15Z only two runs executed instead of one every 10 minutes. Post-v2 scheduled runs are recorded in the v2 section below.

## 10b. Kleep v2 live evidence (historical contract; superseded by v3 on 2026-12-24)

- Local keeper pass against v2 (2026-12-23T15:25–15:28Z, `KEEPER_SECRET` from local keystore, log `v2_keeper_1.log`): started at ledger `6403170`, `policies 0`; bought 16 XLM demo policies (policies 1–16, 1,000 KUSD cover each; first buy tx `fa2dfcc87fb243d3792d96795292898103162b13581be1bc1aa12070a93bb27a`, last `1c1a146787ce29f1894c52df4ab1bb18abf3ab443cbfd10aba3d536efaa0520e`); then `real_cheat_status fresh 0, target 2, fresh_window_s 129600` and bought 2 healthy USDC 100 KUSD-cover policies (policies 17 and 18; txs `b0dd488bc50f9b48b665a8a0bc9abec6f78b3105a346f44bbccdbae423de1a4d` and `d2f948010f8f4641799ed7789be04ef53ae3d8ed41287abed54b357140bae995`). These real buys passed the live `PriceShaky` guard (the last 10 Reflector USDC ticks were `$0.999740`–`$0.999857`, all above `$0.995`). No demo claim was executed.
- `get_policy(17)` confirms the 24-hour wait: `bought_at 1798039668`, `eligible_from 1798126200`, `ends_at 1798644468`, `claim_deadline 1798666068`, `status Open`, `cover 1000000000`, `fee 10000000`.
- Live 24-hour rejection: simulating `claim(17, 1798039800)` (a finished 10-tick window inside the first 24 hours after purchase) returned `HostError: Error(Contract, #2)` = `TooEarly`, checked before any oracle readings or money movement.
- Live `PriceShaky` #11 rejection has **not** been observed on-chain yet because Reflector's USDT/USDC prices have stayed above `$0.995` since v2 deployment; break tests 11 and 13 cover it deterministically against the same contract code.
- **First real v2 payout — reported to the product owner:** policy 1 (XLM demo, owner = keeper `GBOJ622…CT6L`, 10,000,000,000 KUSD base cover), window `1798039800`, preview showed 10/10 found readings `$0.11268`–`$0.11328`, all below the `$0.50` demo floor. Permissionless `claim(1, 1798039800)` sent from the admin CLI: tx `ff00c97fca85ab6175ef7c08e10f4b6d5973c068bc1281dfa7670c691d0f6492`, contract returned `"10000000000"`. `get_policy(1)` afterwards: `status Paid`, `paid_at 1798042558`, `claimed_window 1798039800`; owner keeper KUSD balance `36,760,000,000` base units; market 3 pool free `821,800,000,000`, reserved `170,000,000,000`.
- **Browser demo wallet on v2 (fresh Chromium context against live Vercel):** created throwaway wallet, Friendbot + KUSD faucet → `1,000 KUSD`; **Buy 1,000 KUSD XLM demo cover** → policy **20**, tx `0aca74b4…5ee9a0`, balance `990 KUSD`, policy shown under "Your policies" as `#20 · XLM DEMO OPEN · 1,000 KUSD cover`. No inline or console errors. (Earlier identical check produced policy **19**, tx `c6ad4272…708bc0`, with the same 990 KUSD fee deduction verified on-chain via `balance`.)
- **Cheat card timing:** as expected under the 24-hour real wait, `/api/state` returns `cheat: null` immediately after v2 deployment; the app's empty card explains that a fresh USDC policy needs ~25 hours before its first finished claim window. Policies 17 and 18 were bought at `1798039668`/`1798039868` with `eligible_from = 1798126200`, so the first healthy finished USDC window becomes available around `1798128900` (2026-12-24 16:15 UTC).
- **Landing simplified (user request: fewer info):** commit `c5565c9` rewrote `/` to four compact blocks — hero with the paid-policy receipt, live spot-vs-floor cards (spot, floor, lane only), two test cards (payout / cheat), and a short rules + truth-label strip; removed the 4-stat proof band, 3-step explainer, 4-card rulebook, 11-row error board, full real-vs-stand-in table and duplicate CTA band. Deployed Vercel production `dpl_7iky1eLnArxVRjeriuCNRMGChvm3`. `landing-check.mjs` against https://kleep-six.vercel.app: desktop (1440×900) `scrollHeight 2879` (was 5996), mobile (390×844) `scrollHeight 5342`, `scrollWidth == clientWidth` at both sizes, zero overflowing elements, no console errors/warnings; hero CTA → `/app#payout` (`top 168`, in view), cheat card → `/app#cheat` (`top 168`, in view), mobile sticky CTA → `/app#payout`; no `#how` links remain. `/app` re-checked at both sizes (3 market cards, payout/cheat/wallet present, no overflow, no console errors). Screenshots `kleep/shots/landing-v3-*.png`.

## 10c. Kleep v3 evidence (v3 contract; active app/keeper)

Deployed 2026-12-24 UTC after explicit user approval ("Option A"). Same verified WASM as v2, same admin, KUSD token and Reflector oracle; new contract ID with USDT/USDC `cover_length = 691200` (8 days = 24h wait + 7 protected days); XLM demo unchanged. v2 remained the live app/keeper contract until v3 had a confirmed payout and rejection; v2 hashes above are preserved and labelled v2. After both were confirmed, the app, keeper, README and docs were repointed to v3 on 2026-12-25 (live verification below).

- Contract ID: `CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6`
- WASM: reused the already-installed v2 WASM (`845356f6b37b7e6057efc4b164283ff1eedbc31e03ee579465164035c201383a`, 38,036 bytes); CLI reported "Skipping install because wasm already installed".
- Deploy tx: `b563fcc006b3de850ed9ca9696931e8021f6bd13b7cf2bbe583c94655320505f`
- Constructor: `admin = GB75HNXC57UBX24RKXPPLSL6N5MKATPIHEOFA562E47AVQRQG5HEHP7A`, `token = CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5`, `oracle = CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`.
- Immutable markets created on-chain (verified with live `get_market`):
  - Market 1 `USDT`: floor `$0.98` (`98_000_000_000_000`), fee `100 bps`, waiting `86_400 s` (24 hours), cover length `691_200 s` (8 days = 24h wait + 7 protected days), `is_demo = false`; create tx `62789256b6d68ce27efdbefd93986a3f72713a475de3d0c45a88edba31cf228a`.
  - Market 2 `USDC`: floor `$0.98`, fee `100 bps`, waiting `86_400 s`, cover length `691_200 s`, `is_demo = false`; create tx `0198912aee62efcbed8ea393a015a750b4461df10a59f143b439df544bbc12bf`.
  - Market 3 `XLM`: floor `$0.50` (`50_000_000_000_000`), fee `100 bps`, waiting `0 s` (next tick), cover length `86_400 s`, `is_demo = true`; create tx `9c7fc44b6bbff543eac528a23c1fd1a039a28863f4f26720c4a6cc3c51ca153a`.
- Pool deposits from the underwriter (testnet KUSD): market 1 `500,000,000,000` tx `c9ae0e68469a0d944d3a25de793d09fcdc10e5fd636c95229b3748c262289193`; market 2 `500,000,000,000` tx `17974787260f80fe21d90f6ef9b32d4d949581cfc19a6c5924dd6ab3936e3042`; market 3 `1,000,000,000,000` tx `ad0c76914077c59a364fe41c15737d87086d9d88cd8d816ae4d7995b9865eff0`.

### v3 seeding order: healthy USDC first, then derived-key demo policies

- Two healthy USDC policies were bought with the keeper key **before** demo seeding so their 24-hour clock started immediately: policy #1 tx `2a152abdd652307098ac7755576fcc10919ea14b3a97981e22da7367281cdf0e` (bought_at `1798103229`, eligible_from `1798189800`, ends_at `1798794429`), policy #2 tx `3da26732bf9be9f1ed66f470a27f9dddab54321a2a8292d4de4d66ea634896f3` (bought_at `1798103239`, eligible_from `1798189800`, ends_at `1798794439`). Both owner keeper `GBOJ622Q…CT6L`, cover `1,000,000,000` base units (100 KUSD), fee `10,000,000` (1 KUSD), status `Open`.
- A local keeper pass then bought 16 XLM demo policies (#3–#18) with per-policy throwaway child owners derived from `DEMO_KEY_MASTER`; each child was funded with 2 XLM from the keeper, fauceted `1,000 KUSD`, and signed its own buy. Raw log: [`evidence/keeper-seed-v3.jsonl`](../evidence/keeper-seed-v3.jsonl). First buy tx `72c046970cca9874612f11b94204b9e174022507ba980a2f02837e6fefca21ba` (policy #3), last tx `cb08df9c408b6a1d5d3da2e87c91ca66d206f07526e647f0886ec7c5b0a21453` (policy #18). Every seeded policy logged `owner_matches_policy: true`; all 16 owners matched their derived key in a later read. Keeper closed with `real_cheat_status fresh 2, target 2, fresh_window_s 129600` and `run_done`; it never claimed a demo policy.
- Live `get_pool` after seeding: market 3 free `841,600,000,000`, reserved `160,000,000,000`; market 2 free `498,020,000,000`, reserved `2,000,000,000` (plus market 1 unchanged at `500,000,000,000` free, `0` reserved).
- Per-visitor key scheme: `DEMO_KEY_MASTER` is 64 random hex chars stored only in GitHub Actions secrets and Vercel production environment (sensitive) plus the operator's private temp file; it is never in the repo or browser bundle. Owner key for policy `n` = `Keypair.fromRawEd25519Seed(HMAC-SHA256(Buffer.from(master,"hex"), "kleep-demo-owner-v1:" + n))`. `/api/payout` verifies the derived public key matches the on-chain policy owner and simulates `claim` before returning one policy's throwaway secret to the browser; the browser signs and submits the claim, then reads the owner's KUSD balance. Keys are testnet-only child accounts, never the admin, underwriter, keeper or KUSD issuer key.
- Post-seed clean keeper pass (2026-12-24T09:37:07Z, local, both secrets in env): started at ledger `6416272`, `now 1798105019`, `policies 18`; `demo_status active 16, ripe 0, other_active 0, target 16, min_ripe 5`; `real_cheat_status fresh 2, target 2, fresh_window_s 129600`; `run_done`. No demo claim. Log: [`evidence/keeper-clean-run-v3.jsonl`](../evidence/keeper-clean-run-v3.jsonl).
- Secret scan (working tree excluding build outputs): no Stellar `S…` secret seeds, no `KEEPER_SECRET`/`DEMO_KEY_MASTER` values, no GitHub/Vercel tokens, no private-key headers, no `.env*` files — **NO_SECRET_HITS**.
- **First real v3 payout (per-visitor throwaway key) — 2026-12-24 10:06:34 UTC:** the first demo window (`window_start 1798104000`, ticks 09:20–10:05 UTC) ripened for all 16 XLM demo policies; `/api/state?visitor=local-check-1` showed `ripeCount 16`, `keyableRipeCount 16`, `availableKeyableCount 16`. `tests/visitor-payout-check.mjs` in a fresh Chromium context selected policy **#14**, owner `GBPSIFGFYHKDE3QXZGNSC7L5H2RYDXGFLZGKGBN3QVRKUX437VXQIQWL` (matches its derived key), clicked **Try the payout**, received only that policy's derived throwaway key from `/api/payout`, verified the browser key matched the policy owner, signed the claim, submitted it via `/api/submit`, and showed the owner's KUSD balance rise. Raw log: [`evidence/v3-visitor-payout-local.log`](../evidence/v3-visitor-payout-local.log).
  - **Tx:** `762ca176f072f076a3545baa4a5bed5285b0caec9a5dabe2f8788e36c364f992`; RPC `getTransaction` returned `status SUCCESS`, ledger `6416627`, `createdAt 1798106794` (10:06:34 UTC), return value `"10000000000"`. Explorer: https://stellar.expert/explorer/testnet/tx/762ca176f072f076a3545baa4a5bed5285b0caec9a5dabe2f8788e36c364f992
  - **On-chain policy after claim:** `get_policy(14)` → `status Paid`, `paid_at 1798106794`, `claimed_window 1798104000`, `cover 10000000000`, `fee 100000000`, owner matches derived key `true`; KUSD `balance(owner)` = `19900000000` base units (**1,990 KUSD** = 990 after the 10 KUSD fee + 1,000 payout). UI result: "PAID 1,000 KUSD to your key … balance rose from 990 KUSD to 1,990 KUSD"; the claim record persisted after reload in the same browser; no console logs. Re-preparing a claim on policy #14 afterwards returned `{"ok":false,"code":7,"name":"AlreadyPaid","message":"AlreadyPaid (#7)","raw":"HostError: Error(Contract, #7)"}` — the condition the browser client skips to the next ripe policy on.
  - **Window readings:** 10/10 found, `$0.11663`–`$0.11695`, all below the `$0.50` demo floor (highest `$0.11694681407587` at tick `1798106100`). Pools after the payout: market 1 free `500000000000` / reserved `0`; market 2 free `498020000000` / reserved `2000000000`; market 3 free `841600000000` / reserved `150000000000` (1,000 KUSD cover left the reserve; fee stayed in free pool).
  - **After the claim:** `/api/state` showed 15 ripe/keyable demo policies left; `/api/payout` for a different visitor returned the next ripe keyed policy (#7, `balanceBefore 9900000000`, `claimPreview 10000000000`, `remainingKeyable 14`, no claim sent). `scripts/check-backend.mjs` returned `DEMO {"active":15,"ripe":15,"payoutPolicyId":3}` and `PAYOUT_SIM {"ok":true,"value":"10000000000"}`; `CHEAT_POLICY_ID null` until the healthy USDC window finishes on Dec 25. `tests/payout-fallback-check.mjs` intercepting `/api/payout` as `no-key` showed "No ripe demo payout left to hand out" and the read-only simulation `claim(policy #16, window 1798104000) → 10000000000` (log: [`evidence/v3-payout-fallback-local.log`](../evidence/v3-payout-fallback-local.log)).
  - **Landing receipt updated** to policy #14, highest tick `$0.11695`, tx `762ca176…64f992`. Rebuilt local app: `landing-check.mjs` passed desktop/mobile (no overflow, no console logs; links include the new tx) and `app-check.mjs` passed (`payBtn true`, `cheatCard true`, `wallet true`, no logs); `payout-check.mjs` simulated `PAY 1,000 KUSD` with 10 readings. At that time (before the healthy USDC rejection), live Vercel/keeper remained on v2.
- **Plain-English UI copy for non-crypto visitors (2026-12-25, commit `cc8b0fe`, local v3 server on `:3100`):** no contract, keeper, backend logic, or selector changed; only user-facing wording and supporting CSS. Landing `/` now leads with "Get paid if a digital dollar breaks its floor.", explains Kleep, stablecoins, floors, 5-minute readings, the 45-minute window and play money in the hero lede, adds a "What Kleep is, in plain English." 3-step section before the live prices, and renames UI labels (`Spot` → `Price now`, `Floor` → `Payout floor`, `tick` → `reading`, nav `Truth labels` → `What's real`). `/app` now opens with "Payout cover for digital dollars, live on testnet." and explains both tests and every card in everyday words; technical strings such as `is_demo = true`, `PriceHeld`, `PriceShaky`, `AlreadyBelowFloor`, error numbers and the exact DEMO disclosure remain. Required disclosures still appear in the UI: ~21 hours of Reflector price history, lost payouts after the 6-hour deadline, the 8-day real USDT/USDC term (24-hour wait + 7 protected days), and that a crash predicted more than a day ahead can still be bought into. Truth labels (`REAL`, `DEMO`, `STAND-IN`, `PLACEHOLDER`) are preserved in the landing truth strip, app intro, market cards, badge titles and footer.
  - **Post-rewrite checks (real output, local `http://localhost:3100`, 2026-12-25 01:14–01:22 UTC):** `landing-check.mjs` desktop 1440×900 / mobile 390×844 — `scrollWidth == clientWidth`, `overflow []`, `LOGS none`, hero CTA → `/app#payout`, cheat CTA → `/app#cheat`, mobile sticky CTA → `/app#payout`; `app-check.mjs` — desktop `cards 3, scrollH 3476`, mobile `cards 3, scrollH 6824`, `payBtn true, cheatCard true, wallet true`, `LOGS none`; `payout-check.mjs` — `PAY 1,000 KUSD`, 10 readings, `claim(policy #9, window 1798158600) → 10000000000`, `LOGS none`; `payout-fallback-check.mjs` — none-left message and read-only simulation `claim(policy #3, window 1798158900) → 10000000000`, `LOGS none`; `wallet-check.mjs` — new browser wallet got `1,000 KUSD`, bought policy **#19** (tx `e09d13c8…248f13`), balance after `990 KUSD`, no inline errors, `LOGS none` (log: [`evidence/v3-wallet-check-copy2.log`](../evidence/v3-wallet-check-copy2.log)); `visitor-payout-check.mjs` — claimed policy **#15** with its derived throwaway key, tx `df7d60337f5fa6bbab03a77848d77a84dcc1ad2354b73de324b606e13c4aa15a`, balance `990 → 1,990 KUSD`, receipt persisted after reload, `LOGS none` (log: [`evidence/v3-visitor-payout-copy2.log`](../evidence/v3-visitor-payout-copy2.log)). Ripe/keyable demo policies left after the claim: 14. Secret scan of working tree (88 files, excluding build outputs/artifacts): `NO_SECRET_HITS`, no `.env*` files. Screenshots inspected: `copy2-fold-desktop.png`, `copy2-fold-mobile.png`, `copy2-top-desktop.png`, `copy2-top-mobile.png`, `copy2-try-desktop.png`, `copy2-rules-mobile.png`, `copy2-result.png`, `copy1-payout-desktop.png`, `copy1-payout-mobile.png`, `copy1-wallet-desktop.png`, `copy1-wallet-mobile.png` (in `tests/.artifacts/`, ignored). Live Vercel/keeper were **not** repointed by that change; they were repointed to v3 on 2026-12-25 after the healthy USDC rejection below.

### v3 healthy USDC rejection — real on-chain failed claim (2026-12-25)

- Policy #1 (USDC **REAL**, keeper-owned, 100 KUSD cover, `bought_at 1798103229`, `eligible_from 1798189800`, `ends_at 1798794429`, `claim_deadline 1798816029`) became claimable after its 24-hour wait. Window `1798190400` (ticks `1798190400`–`1798193100`) finished at 10:05 UTC on 2026-12-25. All 10 readings existed: `99968735340549`, `99970200730723`, `99970517990079`, `99969852126312`, `99970268908155`, `99969641566072`, `99969733730880`, `99969891543253`, `99969967780562`, `99970197171984` = `$0.999687`–`$0.999705`, every found reading at or above the `$0.98` floor.
- App simulation `POST /api/simulate-claim {policyId: 1, windowStart: 1798190400}` returned `{"ok":false,"code":6,"name":"PriceHeld","message":"PriceHeld (#6)","raw":"HostError: Error(Contract, #6)"}`.
- **Real failed transaction:** tx `be98854a660376f8bbf6410ab7998247bf136249d5b9e259dabd145c607ad0d3`, contract `CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6`, method `claim(1, 1798190400)`, signed by keeper `GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L` and submitted to Stellar testnet at ledger `6433967` (close time `1798193494`). `preview_claim` was simulated first only to obtain the read-only contract footprint; the submitted transaction was `claim`. Testnet included it and RPC `getTransaction` returned `status FAILED`, ledger `6433969`, `createdAt 1798193504` (10:11:44 UTC), result `tx_failed` → `invoke_host_function: "trapped"`. Diagnostic events contained `error` → contract error `#6` and `host_fn_failed` → `#6`, after ten `price` calls returning the readings above. Network fee charged `5,603` stroops. Explorer: https://stellar.expert/explorer/testnet/tx/be98854a660376f8bbf6410ab7998247bf136249d5b9e259dabd145c607ad0d3
  Raw summary: [`evidence/v3-rejection-tx.json`](../evidence/v3-rejection-tx.json); live backend/state log: [`evidence/v3-rejection-local.log`](../evidence/v3-rejection-local.log).
- **No state change:** after the failed transaction, policy #1 remained `Open`, and the USDC pool stayed `free 498,020,000,000 / reserved 2,000,000,000`. `node scripts/check-backend.mjs` at 10:14:34 UTC returned `CHEAT_POLICY_ID 1`, `PAYOUT_SIM {"ok":true,"value":"10000000000"}`, `CHEAT_SIM {"ok":false,"code":6,"name":"PriceHeld","message":"PriceHeld (#6)","raw":"HostError: Error(Contract, #6)"}`; `/api/state` showed `cheat policy 1, status Open, healthy True, found 10`, `demo active 15, ripe 15, keyable 14, available 14`.

### v3 live repoint, live checks, keeper run, timing and demo video (2026-12-25)

- **Production deploy:** commit `49975ef7d525c984d2ab4509418888914b5d0312` on `main` deployed to Vercel production as `dpl_CcE9w8ihYv7zK5KQY5cxY2W5rZDf` (ready 2026-12-25 ~10:18 UTC; alias https://kleep-six.vercel.app). `GET /` returned HTTP 200 (44,692 bytes) with the new plain-English hero, v3 payout receipt tx `762ca176…64f992`, and no old headline. `/api/prices` returned USDT/USDC `waitingTime 86400`, `coverLength 691200` and XLM `0`/`86400`; live `/api/state` returned payout card policy #5 `keyAvailable true`, cheat card policy #1 `Open` / `healthy true` / `found 10`, demo `active 15, ripe 15, keyable 14, available 14`. Vercel production env has `DEMO_KEY_MASTER` (Encrypted, Production); GitHub repo has secrets `DEMO_KEY_MASTER` and `KEEPER_SECRET`.
- **Live browser checks against https://kleep-six.vercel.app (fresh Chromium contexts, 2026-12-25):**
  - `landing-check.mjs https://kleep-six.vercel.app live-v3`: desktop 1440×900 `scrollW 1440 == clientW`, `overflow []`, `scrollH 3817`, live prices rendered, hero CTA → `/app#payout` (`top 168`, in view), cheat CTA → `/app#cheat` (`top 168`, in view); mobile 390×844 `scrollW 390 == clientW`, `overflow []`, `scrollH 7223`, mobile sticky CTA → `/app#payout`; no console logs/warnings; link to v3 payout tx present. Log: [`evidence/v3-live-landing.log`](../evidence/v3-live-landing.log).
  - `app-check.mjs ... live-v3`: desktop `cards 3, scrollH 3476`, mobile `cards 3, scrollH 7567`; both `payBtn true, cheatCard true, wallet true`, no overflow, `LOGS none`. Log: [`evidence/v3-live-app.log`](../evidence/v3-live-app.log).
  - `payout-check.mjs ... live-v3`: `PAY 1,000 KUSD`, 10/10 readings below `$0.50`, `claim(policy #3, window 1798187400) → 10000000000`, `LOGS none`. Log: [`evidence/v3-live-payout-sim.log`](../evidence/v3-live-payout-sim.log).
  - `visitor-payout-check.mjs ... live-visitor-v3`: fresh browser selected policy **#8**, clicked **Try the payout**, got only its derived throwaway key, signed and sent the claim; result "PAID 1,000 KUSD to your key", balance `990 → 1,990 KUSD`, owner `GA7W…76QV`, tx `46141dee9855e3ef3e0a76f8c5d3e467026181ce1d9b98c418a0bedc0f23ad9e`. RPC `getTransaction`: `status SUCCESS`, ledger `6434086`, `createdAt 1798194089` (10:21:29 UTC). Receipt persisted after reload; `LOGS none`. Log: [`evidence/v3-live-visitor-payout.log`](../evidence/v3-live-visitor-payout.log).
  - `payout-fallback-check.mjs ... live-v3`: with `/api/payout` intercepted as no-key, the none-left message ("NONE LEFT TO HAND OUT RIGHT NOW …") and read-only simulation `claim(policy #3, window 1798187400) → 10000000000` appeared; `LOGS none`. Log: [`evidence/v3-live-payout-fallback.log`](../evidence/v3-live-payout-fallback.log).
  - `wallet-check.mjs ... live-v3`: created a browser demo wallet, Friendbot + faucet → `1,000 KUSD`, bought XLM demo cover → policy **#20**, tx shown as `4e03deb1…777763`, balance `990 KUSD`, policy listed as open with first window 10:25 UTC; no inline errors, `LOGS none`. Log: [`evidence/v3-live-wallet.log`](../evidence/v3-live-wallet.log).
  - Live `/api/simulate-claim {policyId: 1, windowStart: 1798191300}` returned `{"ok":false,"code":6,"name":"PriceHeld","message":"PriceHeld (#6)","raw":"HostError: Error(Contract, #6)"}`; live state after checks showed USDC pool unchanged `free 498,020,000,000 / reserved 2,000,000,000`.
- **GitHub Actions keeper on v3:** manual `workflow_dispatch` run https://github.com/Charles-ace/kleep/actions/runs/51769867973 on `main` commit `49975ef`, created `2026-12-25T10:22:48Z`, completed `10:24:05Z`, conclusion `success`. Event log: `run_start ledger 6434105 now 1798194184 policies 20`; `demo_status active 13, ripe 13, other_active 2, target 16, min_ripe 5`; bought three derived-key XLM demo policies: #21 `8b31153a744eeb7cc5a6bfb2435f3fe45c2df32a0b7f173b2e531929b4528e1f`, #22 `64de9fa4c825bdfdecf40475ba10d0f107b0aa3bbded19a06ffd6d9acae4f33c`, #23 `ab2b6826e6d18806f992651c275b9b5df92b6b02a0679a6ca114ed40153d75df`, each `owner_matches_policy: true`; `real_cheat_status fresh 2, target 2, fresh_window_s 129600`; `run_done`. No demo claim was made. Log: [`evidence/v3-live-keeper-run.log`](../evidence/v3-live-keeper-run.log).
- **Timed judge run (fresh browser, 1440×900):** started `2026-12-25T10:36:55Z`; navigation → landing DOMContentLoaded `1.54 s`; live prices visible `5.82 s`; click hero CTA → `/app#payout` route/anchor `6.07 s`; payout card ready `7.88 s`; **Try the payout** clicked `9.07 s`; real paid result visible `14.93 s` (claim phase `5.86 s`). Policy **#11**, balance `990 → 1,990 KUSD`, tx `23820d0ce813ff1aa1673b6809e68fca3fbfff824bad1202bbce43dcbc390943` (RPC `getTransaction`: `status SUCCESS`, ledger `6434274`, `createdAt 1798195029`), receipt persisted after reload, no console logs. Log: [`evidence/v3-live-judge-timing.log`](../evidence/v3-live-judge-timing.log).
- **State after live checks and timed run (2026-12-25 ~10:38 UTC):** live `/api/state` returned `demo active 17, ripe 12, keyable 11, available 11` (payout card policy #6, `keyAvailable true`; ≥5 ripe buffer held), `cheat policy #1, Open, healthy true, found 10`; pools: USDT free `500,000,000,000` reserved `0`; USDC free `498,020,000,000` reserved `2,000,000,000`; XLM free `782,200,000,000` reserved `170,000,000,000`.
- **Demo video (v3):** replaced release asset `kleep-demo.mp4` at https://github.com/Charles-ace/kleep/releases/download/demo-video/kleep-demo.mp4 (release `demo-video`, title "Kleep — v3 live demo (real Stellar testnet run)"). Downloaded copy verified: **97.5 s**, 1280×800, H.264 (`yuv420p`), 24 fps, no audio track, **3,695,592 bytes**, 303,228 bps, SHA-256 `e5dda8e8b385204a34f75ccb2f4ff44f0f9d7e0b17660acb7bd7c00942af2b15`. Recorded on 2026-12-25 against https://kleep-six.vercel.app in one fresh headless Chromium session at 1280×800 (plain screen recording of the real UI; no captions, overlays or narration). It shows, in order: landing hero and plain-English section; live price vs floor cards; the two test cards; clicking the hero **Try the payout** → `/app#payout`; real per-visitor claim of policy **#13**, result "PAID 1,000 KUSD to your key", balance `990 → 1,990 KUSD`, tx `7559892ab723063735237b4722abaf7c8aaba86d42c38feb96b830ea1761e9f4` (RPC `SUCCESS`, ledger `6434182`, `createdAt 1798194569`); **Try to cheat** → `REJECTED · PriceHeld (#6)` for real USDC policy #1, window `1798191600`; demo wallet create/fund (`1,000 KUSD`) and buy XLM demo cover → policy **#24**, tx shown as `43da8d6f…eeb974`, balance `990 KUSD`. Raw local recording metadata and step timestamps are kept in `C:\Users\akpan\AppData\Local\Temp\kleep\video\v3-recording-meta.json`.
- **README screenshots refreshed:** `docs/media/kleep-cover.png` (live landing fold, 1440×900) and `docs/media/app-workspace.png` (live `/app` top, 1440×900) replaced with screenshots from the live v3 run.

## 10d. Name check — "Kleep" (2026-12-24 UTC)

Checked before the demo video and submission:

- Web search for `"Kleep" product company app` and `"Kleep" stablecoin OR DeFi OR crypto`: found unrelated existing products — **Kleep AI** (kleep.ai, French AI-fashion commerce company, founded 2022, claims Kleep trademark and brand assets), **Kleep** clipboard manager (kleep.io, macOS/Windows), **Kleep AI Song Maker** on the App Store, and kleep.art (AI songs). No Stellar, Soroban or DeFi product named Kleep was found.
- Web search for `"Kleep" trademark`: Justia USPTO record for **KLEEP**, serial **98161822**, applicant **TB Holdings LLC**, status `630 - New Application - Record Initialized Not Assigned To Examiner` (https://trademarks.justia.com/981/61/kleep-98161822.html). Kleep SAS also claims trademark/brand rights for kleep.ai.
- DNS A records (2026-12-24): `kleep.com` → `65.109.113.86`; `kleep.io` → `217.160.0.242`; `kleep.ai` → `76.76.21.21`; `kleep.xyz` → `99.83.224.181`, `166.117.53.61`; `kleep.app`, `kleep.finance`, `kleep.money` → no A record.
- GitHub repository search: `kleep in:name` returned 49 repositories (including unrelated music, simulation, launcher and memory projects); `kleep stellar in:name,description,readme` returned only `Charles-ace/kleep`. `npm view kleep` returned 404.
- **Result: "Kleep" is not a uniquely available name** — several unrelated products and at least one pending US trademark application exist. No crypto/Stellar project named Kleep was found. The name was kept as the product name chosen by the owner; a future public launch should revisit naming/trademark clearance.

## 11. NOT DONE / limitations

- **Freighter / wallet-extension integration — NOT DONE.** The app uses its own one-click browser-generated testnet wallet; Freighter was optional in the brief.
- **Physical phone testing — NOT DONE.** Mobile layout was verified only with Chromium mobile emulation (390×844, mobile user agent + touch) on localhost and on the live URL, not on a physical device.
- **Buying real-market cover from the UI — NOT DONE.** The app's wallet only buys XLM demo cover; real markets are exercised by the keeper and by simulations of the existing real USDC policy.
- **Claiming a visitor's own demo-wallet policy from the UI — NOT DONE.** "Try the payout" claims a ripe demo policy owned by a server-derived throwaway key. A policy bought with the visitor's own demo wallet stays Open until claimed via CLI; the keeper never claims it.
- **DoraHacks submission — NOT DONE.** Waiting on user login and pre-submission sign-off.
- **Mainnet, audit, real stablecoin integration — NOT DONE** (out of scope; testnet only).
- **Sustained 24/7 keeper uptime is not proven.** GitHub Actions cron is best-effort and may be delayed; claims remain permissionless if it lags.
- **Final docs/media/evidence secret scan (2026-12-25):** 100 tracked/untracked working-tree files excluding build outputs and test artifacts — NO_SECRET_HITS; .env* files: 0.
