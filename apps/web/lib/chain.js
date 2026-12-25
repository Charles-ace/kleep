import { createHash } from "node:crypto";
import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import {
  DEMO_COVER,
  FAUCET_KUSD,
  KEEPER_ADDRESS,
  KLEEP_ID,
  KUSD_ID,
  KUSD_UNIT,
  MARKET_META,
  MARKETS,
  MIN_RIPE_DEMO,
  NETWORK,
  ORACLE_ID,
  RPC_URL,
  TARGET_ACTIVE_DEMO,
  TICK,
  WINDOW_SPAN,
} from "./config.js";
import {
  deriveDemoOwnerAddress,
  deriveDemoOwnerKeypair,
} from "./demo-owner.js";

const ERROR_NAMES = {
  1: "NotAligned",
  2: "TooEarly",
  3: "WindowNotFinished",
  4: "ClaimClosed",
  5: "NotEnoughReadings",
  6: "PriceHeld",
  7: "AlreadyPaid",
  8: "AlreadyBelowFloor",
  9: "StalePrice",
  10: "PoolShort",
  11: "PriceShaky",
};

export const rpcServer = new rpc.Server(RPC_URL);

export const u32 = (n) => nativeToScVal(Number(n), { type: "u32" });
export const u64 = (n) => nativeToScVal(BigInt(n), { type: "u64" });
export const i128 = (n) => nativeToScVal(BigInt(n), { type: "i128" });
export const addressScVal = (address) => new Address(address).toScVal();

// Reflector's Asset enum has tuple payloads, so Rust encodes each variant as
// [variantName, payload]. Kleep only uses Asset::Other(Symbol) today.
export function assetScVal(code) {
  return xdr.ScVal.scvVec([
    xdr.ScVal.scvSymbol("Other"),
    xdr.ScVal.scvSymbol(String(code)),
  ]);
}

export function isValidPublicKey(address) {
  return typeof address === "string" && StrKey.isValidEd25519PublicKey(address);
}

export function normalizeStatus(status) {
  return Array.isArray(status) ? status[0] : status;
}

export function explainSimulationError(simOrError) {
  const raw =
    typeof simOrError === "string"
      ? simOrError
      : String(simOrError?.error ?? "Transaction simulation failed");
  const match = raw.match(/Error\(Contract,\s*#(\d+)\)/);
  if (match) {
    const code = Number(match[1]);
    return {
      code,
      name: ERROR_NAMES[code] ?? "ContractError",
      message: `${ERROR_NAMES[code] ?? "ContractError"} (#${code})`,
      raw,
    };
  }
  if (/Error\(WasmVm,\s*InvalidAction\)/.test(raw)) {
    return {
      code: null,
      name: "InvalidAction",
      message: "InvalidAction",
      raw,
    };
  }
  return { code: null, name: "TransactionError", message: "Transaction error", raw };
}

export function buildInvokeTx(sourceAddress, sequence, contractId, method, args = []) {
  const account = new Account(String(sourceAddress), String(sequence));
  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(60)
    .build();
}

export async function openReadSession() {
  const account = await rpcServer.getAccount(KEEPER_ADDRESS);
  return {
    address: account.accountId(),
    sequence: account.sequenceNumber(),
  };
}

export async function simulateRead(session, contractId, method, args = []) {
  const tx = buildInvokeTx(session.address, session.sequence, contractId, method, args);
  const sim = await rpcServer.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`${method}: ${sim.error}`);
  }
  return scValToNative(sim.result.retval);
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from(
    { length: Math.max(1, Math.min(limit, items.length)) },
    async () => {
      for (;;) {
        const index = next;
        next += 1;
        if (index >= items.length) return;
        results[index] = await fn(items[index], index);
      }
    },
  );
  await Promise.all(workers);
  return results;
}

export async function getLiveMarkets(session, latest, extra = {}) {
  const read = (contractId, method, args) =>
    simulateRead(session, contractId, method, args);

  const [marketCountRaw, policyCountRaw] = await Promise.all([
    read(KLEEP_ID, "get_market_count", []),
    extra.withPolicyCount ? read(KLEEP_ID, "get_policy_count", []) : Promise.resolve(null),
  ]);
  const marketCount = Number(marketCountRaw);
  const ids = Array.from({ length: marketCount }, (_, i) => i + 1);

  const [marketsRaw, poolsRaw] = await Promise.all([
    mapLimit(ids, 4, (id) => read(KLEEP_ID, "get_market", [u32(id)])),
    mapLimit(ids, 4, (id) => read(KLEEP_ID, "get_pool", [u32(id)])),
  ]);

  const markets = await mapLimit(marketsRaw, 3, async (m, index) => {
    const id = Number(m.id);
    const meta = MARKET_META[id] ?? {
      code: `M${id}`,
      kind: m.is_demo ? "demo" : "real",
      label: m.is_demo ? "DEMO" : "REAL",
    };
    let latestPrice = null;
    try {
      const lp = await read(ORACLE_ID, "lastprice", [assetScVal(meta.code)]);
      if (lp) {
        latestPrice = {
          price: String(lp.price),
          timestamp: Number(lp.timestamp),
        };
      }
    } catch {
      latestPrice = null;
    }
    const pool = poolsRaw[index];
    return {
      id,
      code: meta.code,
      kind: meta.kind,
      label: meta.label,
      floor: String(m.floor),
      feeBps: Number(m.fee_bps),
      waitingTime: Number(m.waiting_time),
      coverLength: Number(m.cover_length),
      isDemo: Boolean(m.is_demo),
      pool: {
        free: String(pool.free),
        reserved: String(pool.reserved),
      },
      latestPrice,
    };
  });

  return {
    markets,
    marketCount,
    policyCount: policyCountRaw === null ? null : Number(policyCountRaw),
  };
}

export async function getLivePrices() {
  const latest = await rpcServer.getLatestLedger();
  const session = await openReadSession();
  const { markets } = await getLiveMarkets(session, latest, {
    withPolicyCount: false,
  });
  return {
    network: NETWORK,
    ledger: {
      sequence: Number(latest.sequence),
      closeTime: Number(latest.closeTime),
    },
    updatedAt: new Date().toISOString(),
    now: Number(latest.closeTime),
    markets,
  };
}

export function latestFinishedWindow(policy, now) {
  if (now > policy.claimDeadline) return null;
  const maxByTime = Math.floor((now - 1 - WINDOW_SPAN) / TICK) * TICK;
  const maxByEnd = Math.floor((policy.endsAt - WINDOW_SPAN) / TICK) * TICK;
  const windowStart = Math.min(maxByTime, maxByEnd);
  if (windowStart < policy.eligibleFrom) return null;
  return windowStart;
}

async function previewWindow(session, policyId, windowStart) {
  const p = await simulateRead(session, KLEEP_ID, "preview_claim", [
    u32(policyId),
    u64(windowStart),
  ]);
  return {
    found: Number(p.found),
    missing: Number(p.missing),
    readings: p.readings.map((r) => ({
      found: Boolean(r.found),
      price: String(r.price),
      timestamp: Number(r.timestamp),
    })),
  };
}

function normalizePolicy(p) {
  return {
    id: Number(p.id),
    owner: String(p.owner),
    marketId: Number(p.market_id),
    cover: String(p.cover),
    fee: String(p.fee),
    boughtAt: Number(p.bought_at),
    eligibleFrom: Number(p.eligible_from),
    endsAt: Number(p.ends_at),
    claimDeadline: Number(p.claim_deadline),
    status: normalizeStatus(p.status),
    paidAt: Number(p.paid_at),
    claimedWindow: Number(p.claimed_window),
    releasedAt: Number(p.released_at),
  };
}

async function readPolicies(session, count) {
  const ids = Array.from({ length: count }, (_, i) => i + 1);
  const rows = await mapLimit(ids, 8, (id) =>
    simulateRead(session, KLEEP_ID, "get_policy", [u32(id)]),
  );
  return rows.map(normalizePolicy);
}

function makeCard(policy, market, windowStart, preview) {
  const floor = BigInt(market.floor);
  const readings = preview.readings.map((r) => {
    const raw = BigInt(r.price);
    return {
      timestamp: r.timestamp,
      found: r.found,
      price: r.price,
      priceUsd: Number(raw) / 100_000_000_000_000,
      belowFloor: r.found && raw < floor,
    };
  });
  const foundReadings = readings.filter((r) => r.found);
  const allFoundBelowFloor = readings.every((r) => r.found && r.belowFloor);
  const allFoundAtOrAboveFloor = readings.every((r) => r.found && !r.belowFloor);
  const qualifies =
    preview.found >= 8 &&
    foundReadings.every((r) => BigInt(r.price) < floor);
  const healthy =
    preview.found >= 8 &&
    foundReadings.every((r) => BigInt(r.price) >= floor);
  return {
    policyId: policy.id,
    owner: policy.owner,
    marketId: policy.marketId,
    code: market.code,
    kind: market.kind,
    label: market.label,
    floor: market.floor,
    cover: policy.cover,
    fee: policy.fee,
    boughtAt: policy.boughtAt,
    eligibleFrom: policy.eligibleFrom,
    endsAt: policy.endsAt,
    claimDeadline: policy.claimDeadline,
    status: policy.status,
    windowStart,
    lastTick: windowStart + WINDOW_SPAN,
    found: preview.found,
    missing: preview.missing,
    readings,
    qualifies,
    healthy,
    allFoundBelowFloor,
    allFoundAtOrAboveFloor,
  };
}

function withCardError(card, error) {
  return { ...card, previewError: error };
}

async function getRipeDemoCards(session, policies, demoMarket, now) {
  const activeDemo = policies.filter(
    (p) =>
      p.marketId === MARKETS.XLM_DEMO &&
      p.status === "Open" &&
      now <= p.claimDeadline,
  );
  const demoChecks = await mapLimit(activeDemo, 8, async (policy) => {
    const windowStart = latestFinishedWindow(policy, now);
    if (windowStart === null) return { policy, ripe: false, card: null };
    try {
      const p = await previewWindow(session, policy.id, windowStart);
      const card = makeCard(policy, demoMarket, windowStart, p);
      return { policy, ripe: card.qualifies, card };
    } catch (err) {
      return { policy, ripe: false, card: null, error: String(err) };
    }
  });
  const ripeCards = demoChecks
    .filter((c) => c.ripe)
    .map((c) => c.card)
    .sort((a, b) => a.policyId - b.policyId);
  return { activeDemo, ripeCards };
}

function parseSkipList(skip) {
  if (!skip) return [];
  const raw = Array.isArray(skip) ? skip : String(skip).split(",");
  return raw
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
}

// Only policies whose owner is their own derived throwaway key can be handed
// to a visitor as a real claim. A visitor's placement rotates over the ripe
// keyable set so different visitors see different policies; once a policy is
// claimed on-chain it leaves the Open set and the next one is offered.
function pickDemoPayout(ripeCards, { visitor = null, skip = [] } = {}) {
  const skipSet = new Set(parseSkipList(skip));
  const keyable = ripeCards.filter(
    (card) => card.owner === deriveDemoOwnerAddress(card.policyId),
  );
  const available = keyable.filter((card) => !skipSet.has(card.policyId));
  if (available.length > 0) {
    let index = 0;
    if (visitor) {
      const digest = createHash("sha256").update(String(visitor)).digest();
      index = digest.readUInt32BE(0) % available.length;
    }
    return {
      payoutCard: { ...available[index], keyAvailable: true },
      ripeCount: ripeCards.length,
      keyableRipeCount: keyable.length,
      availableKeyableCount: available.length,
    };
  }
  // Fallback: no throwaway-key policy is available right now, but a ripe
  // demo policy may still exist for the read-only simulation.
  const ripeAvailable = ripeCards.filter((card) => !skipSet.has(card.policyId));
  return {
    payoutCard:
      ripeAvailable.length > 0
        ? { ...ripeAvailable[0], keyAvailable: false }
        : null,
    ripeCount: ripeCards.length,
    keyableRipeCount: keyable.length,
    availableKeyableCount: 0,
  };
}

// One full read of the live testnet state for the demo app.
export async function getAppState({
  address = null,
  visitor = null,
  skip = [],
} = {}) {
  const latest = await rpcServer.getLatestLedger();
  const now = Number(latest.closeTime);
  const session = await openReadSession();

  const live = await getLiveMarkets(session, latest, { withPolicyCount: true });
  const markets = live.markets;
  const byId = new Map(markets.map((m) => [m.id, m]));
  const policies = await readPolicies(session, live.policyCount);

  // --- Demo market: count active + ripe policies and surface one ripe card.
  const demoMarket = byId.get(MARKETS.XLM_DEMO);
  const { activeDemo, ripeCards: ripeDemoCards } = await getRipeDemoCards(
    session,
    policies,
    demoMarket,
    now,
  );
  const demoPick = pickDemoPayout(ripeDemoCards, { visitor, skip });
  const payoutCard = demoPick.payoutCard;

  // --- Healthy real policy for the "Try to cheat" card. Prefer USDC and
  // require all ten ticks found and at/above the floor.
  const realCandidates = policies
    .filter(
      (p) =>
        p.status === "Open" &&
        [MARKETS.USDC, MARKETS.USDT].includes(p.marketId) &&
        now <= p.claimDeadline,
    )
    .sort((a, b) => {
      const aPref = a.marketId === MARKETS.USDC ? 0 : 1;
      const bPref = b.marketId === MARKETS.USDC ? 0 : 1;
      return aPref - bPref || a.id - b.id;
    });

  let cheat = null;
  for (const policy of realCandidates) {
    const windowStart = latestFinishedWindow(policy, now);
    if (windowStart === null) continue;
    try {
      const p = await previewWindow(session, policy.id, windowStart);
      const card = makeCard(policy, byId.get(policy.marketId), windowStart, p);
      if (card.healthy && p.found === 10) {
        cheat = card;
        break;
      }
      if (!cheat && card.healthy) cheat = card;
    } catch (err) {
      // Try the next candidate; a transient preview failure should not break
      // the rest of the page.
      if (!cheat) cheat = { error: String(err) };
    }
  }

  // --- Optional wallet view.
  let account = null;
  let yourPolicies = [];
  if (address && isValidPublicKey(address)) {
    const balance = await simulateRead(session, KUSD_ID, "balance", [
      addressScVal(address),
    ]);
    account = { address, kusd: String(balance) };
    yourPolicies = policies
      .filter((p) => p.owner === address)
      .sort((a, b) => b.id - a.id)
      .slice(0, 6)
      .map((p) => {
        const market = byId.get(p.marketId);
        return {
          id: p.id,
          marketId: p.marketId,
          code: market?.code ?? `M${p.marketId}`,
          kind: market?.kind ?? "real",
          label: market?.label ?? "REAL",
          cover: p.cover,
          fee: p.fee,
          boughtAt: p.boughtAt,
          eligibleFrom: p.eligibleFrom,
          endsAt: p.endsAt,
          claimDeadline: p.claimDeadline,
          status: p.status,
        };
      });
  }

  return {
    network: NETWORK,
    ledger: {
      sequence: Number(latest.sequence),
      closeTime: now,
    },
    updatedAt: new Date().toISOString(),
    now,
    tick: TICK,
    constants: {
      targetActiveDemo: TARGET_ACTIVE_DEMO,
      minRipeDemo: MIN_RIPE_DEMO,
      demoCover: String(DEMO_COVER),
      kusdUnit: String(KUSD_UNIT),
      faucetKusd: String(FAUCET_KUSD),
      windowSpan: WINDOW_SPAN,
    },
    markets,
    demo: {
      marketId: MARKETS.XLM_DEMO,
      activeCount: activeDemo.length,
      ripeCount: demoPick.ripeCount,
      keyableRipeCount: demoPick.keyableRipeCount,
      availableKeyableCount: demoPick.availableKeyableCount,
      targetActive: TARGET_ACTIVE_DEMO,
      minRipe: MIN_RIPE_DEMO,
      payout: payoutCard,
    },
    cheat,
    account,
    yourPolicies,
  };
}

// Give one visitor the throwaway owner key for one ripe XLM demo policy, and
// confirm right now that the live contract accepts the claim. Never returns
// the keeper, admin, underwriter or issuer key: the key is derived from
// DEMO_KEY_MASTER for this one policy id and its owner is checked on-chain.
export async function assignPayoutKey({ visitor = null, skip = [] } = {}) {
  const latest = await rpcServer.getLatestLedger();
  const now = Number(latest.closeTime);
  const session = await openReadSession();
  const live = await getLiveMarkets(session, latest, { withPolicyCount: true });
  const demoMarket = live.markets.find((m) => m.id === MARKETS.XLM_DEMO);
  const policies = await readPolicies(session, live.policyCount);
  const { ripeCards } = await getRipeDemoCards(session, policies, demoMarket, now);

  const skipped = parseSkipList(skip);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const pick = pickDemoPayout(ripeCards, { visitor, skip: skipped });
    const card = pick.payoutCard;
    if (!card || !card.keyAvailable) {
      const noRipe = pick.ripeCount === 0;
      return {
        ok: false,
        reason: noRipe ? "no-ripe" : "no-key",
        message: noRipe
          ? "No XLM demo policy is ready to pay right now. The keeper restocks demo policies, and each fresh one needs about 45 minutes of price readings before its first finished window."
          : "No unclaimed demo policy with a throwaway key is left right now. The keeper is restocking; the read-only check is shown until a fresh policy is ready to pay.",
        ripeCount: pick.ripeCount,
        availableKeyableCount: pick.availableKeyableCount,
        fallbackPolicyId: card?.policyId ?? null,
      };
    }

    const keypair = deriveDemoOwnerKeypair(card.policyId);
    if (!keypair || keypair.publicKey() !== card.owner) {
      skipped.push(card.policyId);
      continue;
    }

    // Make sure the live contract still accepts the claim before handing the
    // key over. Another visitor may have claimed this policy just now; if so,
    // skip it and offer the next ripe policy.
    let claimValue = null;
    try {
      const value = await simulateRead(session, KLEEP_ID, "claim", [
        u32(card.policyId),
        u64(card.windowStart),
      ]);
      claimValue = typeof value === "bigint" ? value.toString() : String(value);
    } catch (err) {
      console.error("payout candidate skipped", card.policyId, String(err));
      skipped.push(card.policyId);
      continue;
    }

    const balanceBefore = await simulateRead(session, KUSD_ID, "balance", [
      addressScVal(card.owner),
    ]);
    return {
      ok: true,
      policy: {
        ...card,
        keyAvailable: true,
        secret: keypair.secret(),
        balanceBefore: String(balanceBefore),
      },
      claimPreview: claimValue,
      remainingKeyable: Math.max(0, pick.availableKeyableCount - 1),
      ripeCount: pick.ripeCount,
    };
  }

  return {
    ok: false,
    reason: "none-left",
    message:
      "No unclaimed demo policy with a throwaway key is left right now. The keeper is restocking; the read-only check is shown until a fresh policy is ready to pay.",
    ripeCount: ripeCards.length,
    availableKeyableCount: 0,
  };
}

export async function getKusdBalance(address) {
  if (!isValidPublicKey(address)) {
    return { ok: false, error: "Invalid Stellar address." };
  }
  const session = await openReadSession();
  const value = await simulateRead(session, KUSD_ID, "balance", [
    addressScVal(address),
  ]);
  return { ok: true, address, balance: String(value) };
}

// Build + simulate a allow-listed transaction, returning a prepared XDR for
// the browser wallet to sign. The server never sees the wallet secret.
export async function prepareAction({ action, source, policyId, windowStart }) {
  if (!isValidPublicKey(source)) {
    return { ok: false, error: "Invalid wallet address." };
  }
  const account = await rpcServer.getAccount(source);
  const sequence = account.sequenceNumber();
  let contractId;
  let method;
  let args;

  if (action === "faucet") {
    contractId = KUSD_ID;
    method = "faucet";
    args = [addressScVal(source)];
  } else if (action === "buy_demo_cover") {
    contractId = KLEEP_ID;
    method = "buy";
    args = [addressScVal(source), u32(MARKETS.XLM_DEMO), i128(DEMO_COVER)];
  } else if (action === "claim") {
    if (!Number.isInteger(policyId) || policyId < 1) {
      return { ok: false, error: "Invalid policy id." };
    }
    if (!Number.isInteger(windowStart) || windowStart <= 0) {
      return { ok: false, error: "Invalid window start." };
    }
    contractId = KLEEP_ID;
    method = "claim";
    args = [u32(policyId), u64(windowStart)];
  } else {
    return { ok: false, error: "Unsupported action." };
  }

  const tx = buildInvokeTx(source, sequence, contractId, method, args);
  const sim = await rpcServer.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    const error = explainSimulationError(sim.error);
    return { ok: false, ...error };
  }
  const prepared = await rpcServer.prepareTransaction(tx);
  return {
    ok: true,
    xdr: prepared.toXDR(),
    fee: String(prepared.fee ?? ""),
  };
}

// Simulate only; no signature, no fee, no state change. Used by both cards.
export async function simulateClaimFromSession({ policyId, windowStart }) {
  if (!Number.isInteger(policyId) || policyId < 1) {
    return { ok: false, name: "BadRequest", message: "Invalid policy id.", raw: "" };
  }
  if (!Number.isInteger(windowStart) || windowStart <= 0) {
    return { ok: false, name: "BadRequest", message: "Invalid window start.", raw: "" };
  }
  const session = await openReadSession();
  const tx = buildInvokeTx(
    session.address,
    session.sequence,
    KLEEP_ID,
    "claim",
    [u32(policyId), u64(windowStart)],
  );
  const sim = await rpcServer.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    return { ok: false, ...explainSimulationError(sim.error) };
  }
  const value = scValToNative(sim.result.retval);
  return {
    ok: true,
    value: typeof value === "bigint" ? value.toString() : value,
  };
}

export async function submitSignedXdr(xdrString) {
  let tx;
  try {
    tx = TransactionBuilder.fromXDR(xdrString, Networks.TESTNET);
  } catch {
    return { ok: false, error: "Could not read the signed transaction." };
  }
  const sent = await rpcServer.sendTransaction(tx);
  if (sent.status === "ERROR") {
    return {
      ok: false,
      error: "Testnet rejected the transaction.",
      raw: JSON.stringify(sent),
    };
  }
  const hash = sent.hash;
  for (let i = 0; i < 30; i += 1) {
    const result = await rpcServer.getTransaction(hash);
    if (result.status === "SUCCESS") {
      let value = null;
      try {
        const rawValue = result.returnValue ?? result.resultValue ?? null;
        if (rawValue) {
          const native = scValToNative(rawValue);
          value = typeof native === "bigint" ? native.toString() : native;
        }
      } catch {
        value = null;
      }
      return { ok: true, hash, status: "SUCCESS", value };
    }
    if (result.status === "FAILED") {
      return {
        ok: false,
        hash,
        status: "FAILED",
        error: "Transaction failed on-chain.",
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
  return {
    ok: false,
    hash,
    status: "PENDING",
    error: "Transaction submitted but not confirmed yet. Refresh in a moment.",
  };
}

export async function fundWithFriendbot(address) {
  if (!isValidPublicKey(address)) {
    return { ok: false, error: "Invalid wallet address." };
  }
  const response = await fetch(
    `https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`,
    { method: "GET", cache: "no-store" },
  );
  const text = await response.text();
  if (response.ok) return { ok: true };
  // Friendbot replies 400 when the account is already funded. Treat that as
  // success so retrying a wallet setup is safe.
  if (/already funded|account already exists/i.test(text)) {
    return { ok: true, alreadyFunded: true };
  }
  let message = "Friendbot could not fund the wallet.";
  try {
    const parsed = JSON.parse(text);
    if (parsed?.detail) message = String(parsed.detail);
  } catch {
    // Keep the friendly default.
  }
  return { ok: false, error: message };
}
