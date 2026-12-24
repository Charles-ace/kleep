# Browser checks

Optional Playwright checks used to verify the live UI. They run against
`http://localhost:3000` by default; pass a base URL as the first argument or
set `KLEEP_BASE_URL`:

```bash
npm run verify:landing -- http://localhost:3000
npm run verify:app -- http://localhost:3000
npm run verify:payout -- http://localhost:3000
npm run verify:visitor -- http://localhost:3000 # real claim: consumes one ripe demo policy
npm run verify:payout-fallback -- http://localhost:3000
npm run verify:wallet -- http://localhost:3000   # creates a throwaway demo wallet and buys demo cover
```

For `verify:visitor` and `verify:payout-fallback`, start the server with the
deployment's `DEMO_KEY_MASTER` in its environment; otherwise `/api/payout`
cannot hand out a throwaway key.

Screenshots are written to `tests/.artifacts/` (ignored). The checks use an
installed Chromium: `playwright-core`'s browser cache, `CHROME_PATH`, or a
system Chrome/Edge install.

What each check asserts:

- `landing-check.mjs` — desktop 1440×900 and mobile 390×844 landing layout: no
  horizontal overflow, zero console errors/warnings, hero CTA lands on
  `/app#payout`, cheat card lands on `/app#cheat`, mobile sticky CTA works.
- `app-check.mjs` — `/app` renders the three live market cards, payout card,
  cheat/empty card and wallet section at both viewport sizes, with no
  horizontal overflow or console errors.
- `payout-check.mjs` - clicks **Run payout check** and prints the simulated
  contract result and reading count.
- `visitor-payout-check.mjs` - clicks **Try the payout**; the app gets a ripe
  demo policy's throwaway owner key, signs and sends the real claim, shows the
  balance rise and tx hash, and keeps the record after a reload. Consumes one
  ripe demo policy on testnet.
- `payout-fallback-check.mjs` - intercepts `/api/payout` to return `no-key`,
  checks the "none left" message appears, and confirms the live read-only
  simulation is shown as the fallback.
- `wallet-check.mjs` - clicks **Create demo wallet**, faucets 1,000 KUSD, buys
  1,000 KUSD of XLM demo cover and prints the resulting policy/transaction.
