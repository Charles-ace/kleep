# Browser checks

Optional Playwright checks used to verify the live UI. They run against
`http://localhost:3000` by default; pass a base URL as the first argument or
set `KLEEP_BASE_URL`:

```bash
npm run verify:landing -- http://localhost:3000
npm run verify:app -- http://localhost:3000
npm run verify:payout -- http://localhost:3000
npm run verify:wallet -- http://localhost:3000   # creates a throwaway demo wallet and buys demo cover
```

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
- `payout-check.mjs` — clicks **Run payout check** and prints the simulated
  contract result and reading count.
- `wallet-check.mjs` — clicks **Create demo wallet**, faucets 1,000 KUSD, buys
  1,000 KUSD of XLM demo cover and prints the resulting policy/transaction.
