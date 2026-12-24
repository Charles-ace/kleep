// Live read-only smoke test against Stellar testnet.
// No secret, no signature, no fee.
//
//   node scripts/check-backend.mjs
//
// Prints the three live markets, the ripe demo payout simulation and the
// healthy USDC cheat simulation. Use it to verify the backend before a push
// or after a keeper run.

import {
  getAppState,
  getLivePrices,
  simulateClaimFromSession,
} from "../apps/web/lib/chain.js";

const t0 = Date.now();
const state = await getAppState();
const stateMs = Date.now() - t0;

const prices = await getLivePrices();
const markets = state.markets.map((market) => ({
  id: market.id,
  code: market.code,
  label: market.label,
  spot: market.latestPrice?.price ?? null,
  spotTimestamp: market.latestPrice?.timestamp ?? null,
  floor: market.floor,
  waitingSeconds: market.waitingTime,
  termSeconds: market.coverLength,
}));

console.log("MARKETS", JSON.stringify(markets));
console.log(
  "DEMO",
  JSON.stringify({
    active: state.demo.activeCount,
    ripe: state.demo.ripeCount,
    payoutPolicyId: state.demo.payout?.policyId ?? null,
  }),
);
console.log("CHEAT_POLICY_ID", state.cheat?.policyId ?? null);
console.log("PRICES_MS", Date.now() - t0 - stateMs, "STATE_MS", stateMs);
console.log(
  "LIVE",
  JSON.stringify(
    prices.markets.map((row) => ({
      code: row.code,
      price: row.latestPrice?.price ?? null,
      timestamp: row.latestPrice?.timestamp ?? null,
    })),
  ),
);

const payout = state.demo.payout;
if (payout) {
  const sim = await simulateClaimFromSession({
    policyId: payout.policyId,
    windowStart: payout.windowStart,
  });
  console.log("PAYOUT_SIM", JSON.stringify(sim));
} else {
  console.log("PAYOUT_SIM", "none (no ripe demo policy yet)");
}

if (state.cheat && Number.isInteger(state.cheat.policyId)) {
  const sim = await simulateClaimFromSession({
    policyId: state.cheat.policyId,
    windowStart: state.cheat.windowStart,
  });
  console.log("CHEAT_SIM", JSON.stringify(sim));
} else {
  console.log("CHEAT_SIM", "none (no healthy real policy yet)");
}
