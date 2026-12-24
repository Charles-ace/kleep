// Public testnet deployment constants for Kleep.
// Nothing in this file is secret.

export const NETWORK = "testnet";
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const REPO_URL = "https://github.com/Charles-ace/kleep";

export const ORACLE_ID =
  "CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63";
export const KLEEP_ID =
  "CANV4QUPT7NPYXIK6I22ERKLJNP4AVMTUWWI2MZSE6ZIFRPMHC6SYVL6";
export const KUSD_ID =
  "CD6RP7OENUNTUGVIWAYU2IK6WAJG4I4DWKEEQ42WZOHJEI35UMJKXUM5";
// Public address of the standalone testnet keeper account.
// This is not a secret; the signing key lives only in GitHub Actions secrets.
export const KEEPER_ADDRESS =
  "GBOJ622QUVXJUPOUZLUYXUZUBFS66EZAJ6EF7ZW7QJVOTQ5L5EZ2CT6L";

// KUSD has 7 decimals, the same as classic Stellar issued assets.
export const KUSD_UNIT = 10_000_000n;
// Reflector prices use 14 decimals.
export const PRICE_SCALE = 100_000_000_000_000;

// Market IDs are fixed at deployment.
export const MARKETS = {
  USDT: 1,
  USDC: 2,
  XLM_DEMO: 3,
};

export const MARKET_META = {
  [MARKETS.USDT]: { code: "USDT", kind: "real", label: "REAL" },
  [MARKETS.USDC]: { code: "USDC", kind: "real", label: "REAL" },
  [MARKETS.XLM_DEMO]: { code: "XLM", kind: "demo", label: "DEMO" },
};

// Keeper demo policy parameters.
export const DEMO_COVER = 1_000n * KUSD_UNIT;
// Buffer above the five-ripe minimum: each claim consumes one ripe demo
// policy, and a replacement takes about 45 minutes to ripen.
export const TARGET_ACTIVE_DEMO = 16;
export const MIN_RIPE_DEMO = 5;
// Public faucet amount in KUSD base units.
export const FAUCET_KUSD = 1_000n * KUSD_UNIT;

// Keeper "Try to cheat" buffer: keep a couple of healthy USDC policies open
// so the app always has a real-market policy to try (and fail) to claim.
// Each policy has an 8-day term (24h wait + 7 protected days); cover is
// 100 KUSD, fee 1 KUSD at 100 bps.
// Real markets wait 24 hours after buying before the first claim window
// can even start, and that window needs another 45 minutes to finish. A 36h
// remaining-deadline threshold buys replacements in time to ripen before the
// old buffer expires (~25h to ripen < 36h threshold).
export const REAL_COVER = 100n * KUSD_UNIT;
export const TARGET_FRESH_REAL = 2;
export const REAL_FRESH_WINDOW = 36 * 60 * 60;

// Reflector tick constants.
export const TICK = 300;
export const WINDOW_SPAN = 2_700;
