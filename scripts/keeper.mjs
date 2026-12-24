import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Horizon,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";
import {
  DEMO_COVER,
  HORIZON_URL,
  KLEEP_ID,
  KUSD_ID,
  KUSD_UNIT,
  MARKETS,
  MIN_RIPE_DEMO,
  REAL_COVER,
  REAL_FRESH_WINDOW,
  RPC_URL,
  TARGET_ACTIVE_DEMO,
  TARGET_FRESH_REAL,
  TICK,
  WINDOW_SPAN,
} from "../apps/web/lib/config.js";
import {
  demoOwnerKeysConfigured,
  deriveDemoOwnerKeypair,
  isDemoOwner,
} from "../apps/web/lib/demo-owner.js";

const REAL_MARKETS = new Set([MARKETS.USDT, MARKETS.USDC]);
const DEMO_MARKET = MARKETS.XLM_DEMO;
const UNIT = KUSD_UNIT;

const server = new rpc.Server(RPC_URL);
const horizon = new Horizon.Server(HORIZON_URL);
const secret = process.env.KEEPER_SECRET;
if (!secret) {
  throw new Error("KEEPER_SECRET is required");
}
if (!demoOwnerKeysConfigured()) {
  throw new Error(
    "DEMO_KEY_MASTER is required (64 hex chars) to derive throwaway demo owner keys",
  );
}
const keeper = Keypair.fromSecret(secret);
const keeperAddress = keeper.publicKey();
const keeperScVal = new Address(keeperAddress).toScVal();

const u32 = (n) => nativeToScVal(Number(n), { type: "u32" });
const u64 = (n) => nativeToScVal(BigInt(n), { type: "u64" });
const i128 = (n) => nativeToScVal(BigInt(n), { type: "i128" });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (event) => console.log(JSON.stringify({ ts: new Date().toISOString(), ...event }));

let readSequence = null;
let readAccount = null;

async function getReadAccount() {
  if (!readAccount) {
    const account = await server.getAccount(keeperAddress);
    readSequence = account.sequenceNumber();
    readAccount = new Account(keeperAddress, readSequence);
  }
  return readAccount;
}

async function simulate(contractId, method, args = [], sourceAccount) {
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  return server.simulateTransaction(tx);
}

async function read(method, args = [], contractId = KLEEP_ID) {
  const source = await getReadAccount();
  const sim = await simulate(contractId, method, args, source);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`read ${method} failed: ${sim.error}`);
  }
  return scValToNative(sim.result.retval);
}

async function write(method, args = [], contractId = KLEEP_ID, signer = keeper) {
  const signerAddress = signer.publicKey();
  const account = await server.getAccount(signerAddress);
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(signer);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error(`send ${method} failed: ${JSON.stringify(sent)}`);
  }
  const hash = sent.hash;
  for (let attempt = 0; attempt < 40; attempt++) {
    const result = await server.getTransaction(hash);
    if (result.status === "SUCCESS") {
      if (signerAddress === keeperAddress) {
        readAccount = null;
        readSequence = null;
      }
      return { hash, status: "SUCCESS" };
    }
    if (result.status === "FAILED") {
      throw new Error(`tx ${hash} FAILED: ${JSON.stringify(result.resultXdr ?? result)}`);
    }
    await sleep(1500);
  }
  throw new Error(`timed out waiting for tx ${hash}`);
}

async function accountExists(address) {
  try {
    await server.getAccount(address);
    return true;
  } catch {
    return false;
  }
}

async function fundChildAccount(child) {
  const address = child.publicKey();
  if (await accountExists(address)) return false;
  const source = await horizon.loadAccount(keeperAddress);
  const tx = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.createAccount({ destination: address, startingBalance: "2" }),
    )
    .setTimeout(60)
    .build();
  tx.sign(keeper);
  await horizon.submitTransaction(tx);
  for (let attempt = 0; attempt < 20; attempt++) {
    if (await accountExists(address)) return true;
    await sleep(1000);
  }
  throw new Error(`child account ${address} not visible after funding`);
}

async function buyDemoForChild(expectedId, market, fee) {
  const child = deriveDemoOwnerKeypair(expectedId);
  if (!child) throw new Error("DEMO_KEY_MASTER is missing or malformed");
  const childAddress = child.publicKey();
  if (childAddress === keeperAddress) {
    throw new Error("refusing to reuse the keeper key as a demo owner key");
  }
  await fundChildAccount(child);
  const childScVal = new Address(childAddress).toScVal();
  let balance = BigInt(await read("balance", [childScVal], KUSD_ID));
  if (balance < fee) {
    await write("faucet", [childScVal], KUSD_ID);
    balance = BigInt(await read("balance", [childScVal], KUSD_ID));
  }
  if (balance < fee) {
    throw new Error(`child ${childAddress} has ${balance} KUSD, needs ${fee}`);
  }
  const tx = await write(
    "buy",
    [childScVal, u32(DEMO_MARKET), i128(DEMO_COVER)],
    KLEEP_ID,
    child,
  );
  const actualId = Number(await read("get_policy_count"));
  const policy = normalizePolicy(await read("get_policy", [u32(actualId)]));
  return { child, tx, actualId, policy };
}

function statusOf(policy) {
  return Array.isArray(policy.status) ? policy.status[0] : policy.status;
}

function normalizePolicy(p) {
  return {
    id: Number(p.id),
    owner: p.owner,
    market_id: Number(p.market_id),
    cover: BigInt(p.cover),
    fee: BigInt(p.fee),
    bought_at: Number(p.bought_at),
    eligible_from: Number(p.eligible_from),
    ends_at: Number(p.ends_at),
    claim_deadline: Number(p.claim_deadline),
    status: statusOf(p),
    paid_at: Number(p.paid_at),
    claimed_window: Number(p.claimed_window),
    released_at: Number(p.released_at),
  };
}

function normalizeMarket(m) {
  return {
    id: Number(m.id),
    asset: m.asset,
    floor: BigInt(m.floor),
    fee_bps: Number(m.fee_bps),
    waiting_time: Number(m.waiting_time),
    cover_length: Number(m.cover_length),
    is_demo: Boolean(m.is_demo),
  };
}

/**
 * Latest aligned 10-tick window that is fully finished, inside the policy
 * term, and eligible under the purchase waiting time.
 */
function latestFinishedWindow(policy, now) {
  if (now > policy.claim_deadline) return null;
  const maxByTime = Math.floor((now - 1 - WINDOW_SPAN) / TICK) * TICK;
  const maxByEnd = Math.floor((policy.ends_at - WINDOW_SPAN) / TICK) * TICK;
  const windowStart = Math.min(maxByTime, maxByEnd);
  if (windowStart < policy.eligible_from) return null;
  return windowStart;
}

async function preview(policyId, windowStart) {
  const result = await read("preview_claim", [u32(policyId), u64(windowStart)]);
  return {
    found: Number(result.found),
    missing: Number(result.missing),
    readings: result.readings.map((r) => ({
      found: Boolean(r.found),
      price: BigInt(r.price),
      timestamp: Number(r.timestamp),
    })),
  };
}

function windowQualifies(previewResult, market) {
  if (previewResult.found < 8) return false;
  return previewResult.readings.every(
    (reading) => !reading.found || reading.price < market.floor,
  );
}

async function loadState() {
  const marketCount = Number(await read("get_market_count"));
  const markets = new Map();
  for (let id = 1; id <= marketCount; id++) {
    markets.set(id, normalizeMarket(await read("get_market", [u32(id)])));
  }
  const policyCount = Number(await read("get_policy_count"));
  const policies = [];
  for (let id = 1; id <= policyCount; id++) {
    policies.push(normalizePolicy(await read("get_policy", [u32(id)])));
  }
  return { markets, policies, policyCount };
}

async function processRealClaimsAndReleases(state, now) {
  let releases = 0;
  for (const policy of state.policies) {
    if (policy.status !== "Open") continue;
    const market = state.markets.get(policy.market_id);
    if (!market) continue;

    // Rule: never auto-claim demo policies. Claims below are real markets only.
    if (REAL_MARKETS.has(policy.market_id)) {
      const windowStart = latestFinishedWindow(policy, now);
      if (windowStart !== null) {
        const p = await preview(policy.id, windowStart);
        if (windowQualifies(p, market)) {
          try {
            const tx = await write("claim", [u32(policy.id), u64(windowStart)]);
            policy.status = "Paid";
            log({
              event: "claim_real",
              market_id: policy.market_id,
              policy_id: policy.id,
              window_start: windowStart,
              found: p.found,
              tx: tx.hash,
            });
          } catch (err) {
            log({ event: "claim_real_failed", policy_id: policy.id, error: String(err) });
          }
        }
      }
    }

    // Release is permissionless and only valid after the claim deadline.
    if (now > policy.claim_deadline && releases < 8) {
      try {
        const tx = await write("release", [u32(policy.id)]);
        policy.status = "Released";
        releases += 1;
        log({ event: "release_expired", market_id: policy.market_id, policy_id: policy.id, tx: tx.hash });
      } catch (err) {
        log({ event: "release_failed", policy_id: policy.id, error: String(err) });
      }
    }
  }
}

async function countDemo(state, now) {
  let active = 0;
  let ripe = 0;
  let other = 0;
  for (const policy of state.policies) {
    if (policy.market_id !== DEMO_MARKET || policy.status !== "Open") continue;
    if (now > policy.claim_deadline) continue;
    const serviceOwned = isDemoOwner(policy.id, policy.owner);
    if (!serviceOwned) {
      other += 1;
      continue;
    }
    active += 1;
    const windowStart = latestFinishedWindow(policy, now);
    if (windowStart === null) continue;
    try {
      const p = await preview(policy.id, windowStart);
      const market = state.markets.get(DEMO_MARKET);
      if (windowQualifies(p, market)) ripe += 1;
    } catch (err) {
      log({ event: "demo_preview_failed", policy_id: policy.id, error: String(err) });
    }
  }
  return { active, ripe, other };
}

async function maintainDemo(state, now) {
  const market = state.markets.get(DEMO_MARKET);
  if (!market || !market.is_demo) {
    log({ event: "demo_market_missing" });
    return;
  }
  const { active, ripe, other } = await countDemo(state, now);
  log({
    event: "demo_status",
    active,
    ripe,
    other_active: other,
    target: TARGET_ACTIVE_DEMO,
    min_ripe: MIN_RIPE_DEMO,
  });

  let toBuy = Math.max(0, TARGET_ACTIVE_DEMO - active);
  if (toBuy === 0) return;

  const fee = (DEMO_COVER * BigInt(market.fee_bps)) / 10_000n;
  const pool = await read("get_pool", [u32(DEMO_MARKET)]);
  const free = BigInt(pool.free);
  const maxByPool = free / DEMO_COVER;
  if (maxByPool < BigInt(toBuy)) {
    log({ event: "demo_pool_short", free: free.toString(), needed: toBuy, cover: DEMO_COVER.toString() });
    toBuy = Number(maxByPool);
  }
  if (toBuy <= 0) return;

  for (let i = 0; i < toBuy; i++) {
    try {
      // Each demo policy gets its own throwaway owner key, derived from
      // DEMO_KEY_MASTER + the next policy id. The browser can then load that
      // single testnet key to claim its own payout. No admin, underwriter,
      // keeper or issuer key is ever handed out.
      const before = Number(await read("get_policy_count"));
      const expectedId = before + 1;
      const { child, tx, actualId, policy } = await buyDemoForChild(
        expectedId,
        market,
        fee,
      );
      const ownerMatches = policy.owner === child.publicKey();
      log({
        event: "buy_demo",
        market_id: DEMO_MARKET,
        cover: DEMO_COVER.toString(),
        policy_count: actualId,
        policy_id: actualId,
        expected_id: expectedId,
        owner: child.publicKey(),
        owner_matches_policy: ownerMatches,
        tx: tx.hash,
      });
    } catch (err) {
      log({ event: "buy_demo_failed", error: String(err) });
      break;
    }
  }
}

async function ensureKusd(needed) {
  let balance = BigInt(
    await read("balance", [new Address(keeperAddress).toScVal()], KUSD_ID),
  );
  if (balance < needed) {
    const faucetTx = await write("faucet", [keeperScVal], KUSD_ID);
    log({ event: "faucet", tx: faucetTx.hash });
    balance = BigInt(
      await read("balance", [new Address(keeperAddress).toScVal()], KUSD_ID),
    );
  }
  return balance;
}

/**
 * Keep a rolling buffer of fresh healthy USDC policies so the app's
 * "Try to cheat" card always has a real-market policy to test. These are
 * bought, never auto-claimed while healthy, and released after their claim
 * deadline like any other expired policy.
 */
async function maintainRealCheatCard(state, now) {
  const market = state.markets.get(MARKETS.USDC);
  if (!market || market.is_demo) {
    log({ event: "real_market_missing" });
    return;
  }
  const fresh = state.policies.filter(
    (p) =>
      p.market_id === MARKETS.USDC &&
      p.status === "Open" &&
      p.claim_deadline - now > REAL_FRESH_WINDOW,
  );
  log({
    event: "real_cheat_status",
    fresh: fresh.length,
    target: TARGET_FRESH_REAL,
    fresh_window_s: REAL_FRESH_WINDOW,
  });

  let toBuy = Math.max(0, TARGET_FRESH_REAL - fresh.length);
  if (toBuy === 0) return;

  const fee = (REAL_COVER * BigInt(market.fee_bps)) / 10_000n;
  const pool = await read("get_pool", [u32(MARKETS.USDC)]);
  const free = BigInt(pool.free);
  const maxByPool = free / REAL_COVER;
  if (maxByPool < BigInt(toBuy)) {
    log({
      event: "real_pool_short",
      free: free.toString(),
      needed: toBuy,
      cover: REAL_COVER.toString(),
    });
    toBuy = Number(maxByPool);
  }
  if (toBuy <= 0) return;

  if (fee > 0n) {
    const balance = await ensureKusd(fee * BigInt(toBuy));
    const maxByFee = balance / fee;
    if (maxByFee < BigInt(toBuy)) {
      log({
        event: "real_fee_short",
        balance: balance.toString(),
        fee: fee.toString(),
        needed: toBuy,
      });
      toBuy = Number(maxByFee);
    }
  }
  if (toBuy <= 0) return;

  for (let i = 0; i < toBuy; i++) {
    try {
      const tx = await write("buy", [
        keeperScVal,
        u32(MARKETS.USDC),
        i128(REAL_COVER),
      ]);
      const after = Number(await read("get_policy_count"));
      log({
        event: "buy_real_cheat",
        market_id: MARKETS.USDC,
        cover: REAL_COVER.toString(),
        policy_count: after,
        tx: tx.hash,
      });
    } catch (err) {
      log({ event: "buy_real_cheat_failed", error: String(err) });
      break;
    }
  }
}

export async function runOnce() {
  const latest = await server.getLatestLedger();
  const now = Number(latest.closeTime);
  const state = await loadState();
  log({
    event: "run_start",
    ledger: latest.sequence,
    now,
    policies: state.policyCount,
    keeper: keeperAddress,
  });
  await processRealClaimsAndReleases(state, now);
  // Re-load policies after real claims/releases so demo counting is fresh.
  const fresh = await loadState();
  await maintainDemo(fresh, now);
  await maintainRealCheatCard(fresh, now);
  log({ event: "run_done" });
}

const once = process.argv.includes("--once");
if (once) {
  await runOnce();
} else {
  log({ event: "keeper_loop_start", interval_ms: 600_000 });
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      await runOnce();
    } catch (err) {
      log({ event: "run_error", error: String(err), stack: err?.stack });
    }
    await sleep(600_000);
  }
}
