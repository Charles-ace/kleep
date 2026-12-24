"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FloorLane from "./FloorLane";
import LabelBadge from "./LabelBadge";
import ReadingsGrid, { ReadingsLegend } from "./ReadingsGrid";
import {
  KLEEP_ID,
  REPO_URL,
  KUSD_ID,
  ORACLE_ID,
  TARGET_ACTIVE_DEMO,
  MIN_RIPE_DEMO,
} from "@/lib/config.js";
import {
  formatBps,
  formatDuration,
  formatKusd,
  formatPrice,
  formatUtcClock,
  formatUtcDateTime,
  formatUtcTime,
  formatUsd,
  formatWindow,
  priceFromRaw,
  shortAddress,
  shortHash,
} from "@/lib/format.js";

const STORAGE_KEY = "kleep.demoWallet.v1";
const VISITOR_KEY = "kleep.visitor.v1";
const CLAIMED_KEY = "kleep.claimedPayout.v1";
const EXPLORER = "https://stellar.expert/explorer/testnet";
const POLL_MS = 15_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function postJson(path, body) {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    let json;
    try {
      json = await response.json();
    } catch {
      json = { ok: false, error: "The server sent an unreadable response." };
    }
    return json;
  } catch (err) {
    return {
      ok: false,
      name: "NetworkError",
      error: "Could not reach the app server. Check your connection and try again.",
      message: "Could not reach the app server.",
      raw: String(err),
    };
  }
}

async function signXdr(walletArg, xdr) {
  const { Keypair, Networks, TransactionBuilder } = await import(
    "@stellar/stellar-sdk"
  );
  const tx = TransactionBuilder.fromXDR(xdr, Networks.TESTNET);
  tx.sign(Keypair.fromSecret(walletArg.secret));
  return tx.toXDR();
}

function readStoredWallet() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.publicKey === "string" &&
      typeof parsed?.secret === "string" &&
      parsed.publicKey.startsWith("G") &&
      parsed.secret.startsWith("S")
    ) {
      return { publicKey: parsed.publicKey, secret: parsed.secret };
    }
  } catch {
    // Ignore a blocked or corrupt session store.
  }
  return null;
}

function saveWallet(walletArg) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(walletArg));
  } catch {
    // The wallet still works for this page view even if storage is blocked.
  }
}

function clearWallet() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

function readOrCreateVisitorId() {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (id && id.length <= 128) return id;
    id =
      globalThis.crypto?.randomUUID?.() ??
      `visitor-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    window.localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return `visitor-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

function readClaimedPayout() {
  try {
    const raw = window.localStorage.getItem(CLAIMED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      Number.isInteger(parsed?.policyId) &&
      typeof parsed?.txHash === "string" &&
      typeof parsed?.owner === "string"
    ) {
      return parsed;
    }
  } catch {
    // Ignore a blocked or corrupt local store.
  }
  return null;
}

function saveClaimedPayout(record) {
  try {
    window.localStorage.setItem(CLAIMED_KEY, JSON.stringify(record));
  } catch {
    // The claim still succeeded even if local storage is blocked.
  }
}

function durationLabel(seconds) {
  if (Number(seconds) === 86_400) return "24 hours";
  return formatDuration(seconds);
}

function MarketCard({ market }) {
  const spot = market.latestPrice
    ? priceFromRaw(market.latestPrice.price)
    : null;
  return (
    <article className="market-card app-market-card">
      <header className="market-card-head">
        <div>
          <h3 className="market-code">{market.code}</h3>
          <p className="market-kind">
            {market.isDemo
              ? "XLM demo market · floor above spot"
              : "Real stablecoin market"}
          </p>
        </div>
        <LabelBadge label={market.label} />
      </header>
      <div className="market-numbers">
        <div>
          <span className="tiny-label">Spot</span>
          <span className="market-price mono">
            {spot === null ? "—" : formatUsd(spot, 4)}
          </span>
          {market.latestPrice && (
            <span className="price-stamp mono">
              tick {formatUtcTime(market.latestPrice.timestamp)} UTC
            </span>
          )}
        </div>
        <div className="market-floor-num">
          <span className="tiny-label">Floor</span>
          <span className="mono">
            {formatUsd(priceFromRaw(market.floor), 2)}
          </span>
          <span className="price-stamp mono">immutable</span>
        </div>
      </div>
      <FloorLane floorRaw={market.floor} priceRaw={market.latestPrice?.price ?? null} />
      <dl className="app-market-terms">
        <div>
          <dt>Waiting</dt>
          <dd>{formatDuration(market.waitingTime)}</dd>
        </div>
        <div>
          <dt>Term</dt>
          <dd>{durationLabel(market.coverLength)}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>
            {formatBps(market.feeBps)}{" "}
            <LabelBadge label="PLACEHOLDER" title="Fee rate is a placeholder" />
          </dd>
        </div>
      </dl>
      <p className="pool-line">
        <span>
          Pool free <strong>{formatKusd(market.pool.free, 0)}</strong>
        </span>
        <span>
          reserved <strong>{formatKusd(market.pool.reserved, 0)}</strong>
        </span>
        <LabelBadge label="STAND-IN" title="KUSD is a test dollar" />
      </p>
      {market.isDemo && (
        <p className="market-note">
          <code>is_demo = true</code> sets the floor above spot and skips the
          buy-time <code>AlreadyBelowFloor</code> and real-market{" "}
          <code>PriceShaky</code> checks only. Every claim rule is identical to
          real markets.
        </p>
      )}
    </article>
  );
}

function ResultPanel({ result, idleText, successTitle, successDetail, rejectTitle }) {
  if (!result) {
    return (
      <div className="result-panel result-idle" aria-live="polite">
        <p className="result-kicker">CONTRACT ANSWER</p>
        <p className="result-idle-text">{idleText}</p>
      </div>
    );
  }
  if (result.ok) {
    return (
      <div className="result-panel result-pass" aria-live="polite">
        <p className="result-kicker">CONTRACT ANSWER · SIMULATION</p>
        <p className="result-big">{successTitle(result)}</p>
        <p className="result-detail">{successDetail(result)}</p>
        <code className="result-raw">
          claim(policy #{result.policyId}, window {result.windowStart}) →{" "}
          {result.value}
        </code>
      </div>
    );
  }
  const isContractRejection = Boolean(
    result.name && !["NetworkError", "TransactionError", "BadRequest"].includes(result.name),
  );
  return (
    <div
      className={`result-panel ${isContractRejection ? "result-reject" : "result-error"}`}
      aria-live="polite"
    >
      <p className="result-kicker">
        {isContractRejection ? "CONTRACT ANSWER · SIMULATION" : "COULD NOT CHECK"}
      </p>
      <p className="result-big">
        {isContractRejection
          ? rejectTitle(result)
          : result.message || result.error || "Testnet did not answer. Try again."}
      </p>
      {result.raw && (
        <code className="result-raw">
          {result.policyId
            ? `claim(policy #${result.policyId}, window ${result.windowStart}) → `
            : ""}
          {result.raw}
        </code>
      )}
    </div>
  );
}

function TxBanner({ tx, kind }) {
  if (!tx || tx.kind !== kind) return null;
  const title =
    kind === "claim"
      ? `On-chain claim confirmed · ${tx.value ? formatKusd(tx.value, 0) : "cover"} paid`
      : `Cover bought on the XLM demo market${tx.value ? ` · policy #${tx.value}` : ""}`;
  return (
    <div className="tx-banner" role="status">
      <span className="tx-check" aria-hidden="true">
        ✓
      </span>
      <div>
        <p className="tx-title">{title}</p>
        <a
          className="tx-link mono"
          href={`${EXPLORER}/tx/${tx.hash}`}
          target="_blank"
          rel="noreferrer"
        >
          {shortHash(tx.hash)} · view transaction ↗
        </a>
      </div>
    </div>
  );
}

function VisitorClaimPanel({ claimedPayout, claimFlow }) {
  if (claimedPayout) {
    return (
      <div
        className="result-panel result-pass visitor-claim-pass"
        aria-live="polite"
      >
        <p className="result-kicker">ON-CHAIN CLAIM · YOUR THROWAWAY KEY</p>
        <p className="result-big">
          PAID {formatKusd(claimedPayout.value, 0)} to your key
        </p>
        <p className="result-detail">
          Policy #{claimedPayout.policyId}: the throwaway owner balance rose
          from {formatKusd(claimedPayout.balanceBefore, 2)} to{" "}
          {formatKusd(claimedPayout.balanceAfter, 2)} KUSD. You signed and sent
          the claim yourself; the keeper never claims demo policies.
        </p>
        <p className="result-detail mono">
          owner {shortAddress(claimedPayout.owner)} · testnet only · saved in
          this browser
        </p>
        <a
          className="tx-link mono"
          href={`${EXPLORER}/tx/${claimedPayout.txHash}`}
          target="_blank"
          rel="noreferrer"
        >
          tx {shortHash(claimedPayout.txHash)} · view transaction ↗
        </a>
      </div>
    );
  }
  if (claimFlow?.status === "none") {
    return (
      <div className="result-panel result-reject" aria-live="polite">
        <p className="result-kicker">NO KEYED POLICY LEFT RIGHT NOW</p>
        <p className="result-big">No ripe demo payout left to hand out.</p>
        <p className="result-detail">{claimFlow.message}</p>
      </div>
    );
  }
  if (claimFlow?.status === "error") {
    return (
      <div className="result-panel result-error" aria-live="polite">
        <p className="result-kicker">CLAIM NOT SENT</p>
        <p className="result-big">
          {claimFlow.message || "The claim transaction did not go through."}
        </p>
        <p className="result-detail">
          Run the read-only simulation or try again once the next demo policy
          ripens. No real money is involved.
        </p>
      </div>
    );
  }
  if (claimFlow?.status === "working") {
    return (
      <div className="result-panel result-idle" aria-live="polite">
        <p className="result-kicker">TRY THE PAYOUT · WORKING</p>
        <p className="result-idle-text">{claimFlow.message}</p>
      </div>
    );
  }
  return null;
}

function PayoutCard({
  state,
  card,
  busy,
  result,
  claimedPayout,
  claimFlow,
  onSimulate,
  onTryPayout,
}) {
  if (!card) {
    return (
      <article className="action-card action-card-payout" id="payout">
        <header className="action-card-head">
          <div>
            <p className="action-kicker">CARD 01 · RIPE DEMO POLICY</p>
            <h3>Try the payout</h3>
          </div>
          <LabelBadge label="DEMO" />
        </header>
        <VisitorClaimPanel
          claimedPayout={claimedPayout}
          claimFlow={claimFlow}
        />
        <div className="empty-card">
          <p>
            No ripe XLM demo policy right now. The keeper keeps{" "}
            {TARGET_ACTIVE_DEMO} active demo policies so at least{" "}
            {MIN_RIPE_DEMO} stay ripe; a replacement takes about 45 minutes to
            season.
          </p>
          <p className="mono">ripening…</p>
        </div>
      </article>
    );
  }

  const found = card.readings.filter((r) => r.found);
  const highest = found.length
    ? Math.max(...found.map((r) => r.priceUsd))
    : null;
  const isBusy = busy === "payout-sim" || busy === "payout-key";
  const canHandKey = Boolean(card.keyAvailable) && !claimedPayout;
  const floorUsd = formatUsd(priceFromRaw(card.floor), 2);

  return (
    <article className="action-card action-card-payout" id="payout">
      <header className="action-card-head">
        <div>
          <p className="action-kicker">CARD 01 · RIPE DEMO POLICY</p>
          <h3>Try the payout</h3>
        </div>
        <LabelBadge label="DEMO" />
      </header>
      <p className="action-sub">
        A ripe XLM demo policy: its window is finished inside the term, and
        every reading sits below the {floorUsd} demo floor. Press{" "}
        <strong>Try the payout</strong> to get this policy's throwaway owner
        key, send the claim yourself, and watch that account's KUSD balance
        rise. Prefer not to touch a key? Run the read-only check below.
      </p>

      <dl className="action-metrics">
        <div>
          <dt>Policy</dt>
          <dd className="mono">#{card.policyId}</dd>
        </div>
        <div>
          <dt>Window (UTC)</dt>
          <dd className="mono">{formatWindow(card.windowStart)}</dd>
        </div>
        <div>
          <dt>Cover</dt>
          <dd className="mono">
            {formatKusd(card.cover, 0)} <LabelBadge label="STAND-IN" />
          </dd>
        </div>
      </dl>

      <div className="readings-wrap">
        <div className="readings-head">
          <span className="tiny-label">10 ticks · 5 minutes apart</span>
          <span className="readings-count mono">
            {card.found}/10 found · {card.missing} missing
          </span>
        </div>
        <ReadingsGrid
          readings={card.readings}
          label={`Ten XLM demo readings for policy ${card.policyId}, all below the ${floorUsd} floor`}
        />
        <div className="readings-summary">
          <span className="summary-ok">
            Every found reading is below {floorUsd}
          </span>
          <span className="mono">
            highest {highest === null ? "—" : formatUsd(highest, 4)}
          </span>
        </div>
      </div>

      <VisitorClaimPanel
        claimedPayout={claimedPayout}
        claimFlow={claimFlow}
      />

      <ResultPanel
        result={result}
        idleText="Run the read-only payout check: ask the live contract what a claim returns. This is a simulation — no wallet, no fee, no state change. Claiming needs 8 of 10 readings, every found reading below floor."
        successTitle={(r) => `PAY ${formatKusd(r.value, 0)}`}
        successDetail={() =>
          `Every found reading (${card.found}/10) is below ${floorUsd}. The contract would move the full cover to the policy owner and mark the policy Paid.`
        }
        rejectTitle={(r) => `REJECTED · ${r.message || r.name}`}
      />

      <div className="action-buttons">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onTryPayout}
          disabled={isBusy || !canHandKey}
        >
          {busy === "payout-key"
            ? "Claiming with throwaway key…"
            : claimedPayout
              ? "Payout already claimed"
              : card.keyAvailable
                ? "Try the payout"
                : "No keyed policy left"}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={onSimulate}
          disabled={isBusy}
        >
          {busy === "payout-sim" ? "Asking the contract…" : "Run payout check"}
        </button>
      </div>

      {!card.keyAvailable && !claimedPayout && (
        <p className="action-note">
          No unclaimed keyed demo policy is left to hand out right now, so this
          card falls back to the read-only simulation. The keeper restocks
          demo policies; a fresh one needs about 45 minutes for its first
          finished window.
        </p>
      )}

      <p className="action-note">
        Try the payout hands you this XLM demo policy&apos;s throwaway testnet owner
        key — never the admin, underwriter, keeper, or KUSD issuer key — so you
        can send the claim and watch that account&apos;s balance rise. One claim
        per browser visitor (recorded in this browser). Claim is permissionless
        and pays the policy owner; the keeper never auto-claims demo policies.
        No real money.
      </p>
    </article>
  );
}

function CheatCard({ card, busy, result, onCheat }) {
  if (!card || card.error) {
    return (
      <article className="action-card action-card-cheat" id="cheat">
        <header className="action-card-head">
          <div>
            <p className="action-kicker">CARD 02 · HEALTHY REAL POLICY</p>
            <h3>Try to cheat</h3>
          </div>
          <LabelBadge label="REAL" />
        </header>
        <div className="empty-card">
          <p>
            No healthy USDC policy has a finished claim window yet. Real
            markets wait 24 hours after buying, so a fresh policy needs about
            25 hours before its first finished window. The keeper keeps USDC
            policies open and this card fills in automatically once one
            qualifies.
          </p>
        </div>
      </article>
    );
  }

  const found = card.readings.filter((r) => r.found);
  const lowest = found.length
    ? Math.min(...found.map((r) => r.priceUsd))
    : null;
  const floorUsd = formatUsd(priceFromRaw(card.floor), 2);
  const isBusy = busy === "cheat";

  return (
    <article className="action-card action-card-cheat" id="cheat">
      <header className="action-card-head">
        <div>
          <p className="action-kicker">CARD 02 · HEALTHY REAL POLICY</p>
          <h3>Try to cheat</h3>
        </div>
        <LabelBadge label="REAL" />
      </header>
      <p className="action-sub">
        A healthy USDC policy where the stablecoin held above its {floorUsd}{" "}
        floor. Try to claim it anyway — the same on-chain function decides.
      </p>

      <dl className="action-metrics">
        <div>
          <dt>Policy</dt>
          <dd className="mono">#{card.policyId}</dd>
        </div>
        <div>
          <dt>Window (UTC)</dt>
          <dd className="mono">{formatWindow(card.windowStart)}</dd>
        </div>
        <div>
          <dt>Cover</dt>
          <dd className="mono">
            {formatKusd(card.cover, 0)} <LabelBadge label="STAND-IN" />
          </dd>
        </div>
      </dl>

      <div className="readings-wrap readings-wrap-held">
        <div className="readings-head">
          <span className="tiny-label">10 ticks · 5 minutes apart</span>
          <span className="readings-count mono">
            {card.found}/10 found · {card.missing} missing
          </span>
        </div>
        <ReadingsGrid
          readings={card.readings}
          label={`Ten USDC readings for policy ${card.policyId}, all at or above the ${floorUsd} floor`}
        />
        <div className="readings-summary readings-summary-held">
          <span className="summary-held">
            Every found reading is at or above {floorUsd}
          </span>
          <span className="mono">
            lowest {lowest === null ? "—" : formatUsd(lowest, 4)}
          </span>
        </div>
      </div>

      <ResultPanel
        result={result}
        idleText="Press the button to ask the live contract. This is a simulation: no wallet, no fee, no state change. Watch it refuse a perfectly real-looking policy."
        successTitle={(r) => `UNEXPECTED · PAY ${formatKusd(r.value, 0)}`}
        successDetail={() =>
          "The contract accepted this window. Check the readings and the floor before trusting the market state."
        }
        rejectTitle={(r) =>
          r.name === "PriceHeld"
            ? `REJECTED · ${r.message}`
            : `REJECTED · ${r.message || r.name}`
        }
      />

      <div className="action-buttons">
        <button
          type="button"
          className="btn btn-cheat"
          onClick={onCheat}
          disabled={isBusy}
        >
          {isBusy ? "Asking the contract…" : "Try to cheat"}
        </button>
      </div>

      <p className="action-note">
        Why it fails: the payout needs every found reading below the floor.
        PriceHeld (#6) is checked before any money moves, so this policy stays
        open and the pool is untouched.
      </p>
    </article>
  );
}

function WalletSection({
  wallet,
  walletReady,
  balance,
  busy,
  error,
  policyList,
  copied,
  lastTx,
  feeBase,
  onCreate,
  onFund,
  onBuy,
  onReset,
  onCopy,
}) {
  const hasBalance = balance !== null && balance !== undefined;
  const enoughForFee = hasBalance && BigInt(balance) >= feeBase;
  const busyWallet = busy === "wallet";

  return (
    <section className="wallet-section" id="wallet" aria-labelledby="wallet-title">
      <div className="wallet-copy">
        <p className="eyebrow">Your turn · under 2 minutes</p>
        <h2 id="wallet-title">A throwaway wallet, then real testnet cover.</h2>
        <p className="wallet-lede">
          One click generates a keypair in this browser, funds it with testnet
          XLM through Friendbot, and sends 1,000 test KUSD from the public
          faucet. No sign-up, no extension, no real funds.
        </p>
        <ol className="wallet-steps">
          <li>
            <span className="step-dot">1</span>
            <span>
              <strong>Create.</strong> Friendbot funds network fees.
            </span>
          </li>
          <li>
            <span className="step-dot">2</span>
            <span>
              <strong>Faucet.</strong> 1,000 KUSD test dollars{" "}
              <LabelBadge label="STAND-IN" />
            </span>
          </li>
          <li>
            <span className="step-dot">3</span>
            <span>
              <strong>Buy cover.</strong> Pay the 10 KUSD demo fee; the pool
              reserves 1,000 KUSD of cover.
            </span>
          </li>
        </ol>
        <p className="wallet-fine">
          The secret stays in this tab&apos;s sessionStorage and disappears when
          the tab closes. Testnet only. Never send real funds to this wallet.
          Claims depend on about 21 hours of Reflector history; an unclaimed
          payout is lost after the 6-hour deadline.
        </p>
      </div>

      <div className="wallet-card">
        {!walletReady ? (
          <div className="wallet-skeleton" aria-hidden="true">
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-price" />
            <div className="skeleton skeleton-line" />
          </div>
        ) : !wallet ? (
          <div className="wallet-empty">
            <div className="wallet-kv">
              <span>Network</span>
              <strong>Stellar testnet</strong>
            </div>
            <div className="wallet-kv">
              <span>Funding</span>
              <strong>Friendbot · free testnet XLM</strong>
            </div>
            <div className="wallet-kv">
              <span>Test dollars</span>
              <strong>
                1,000 KUSD faucet <LabelBadge label="STAND-IN" />
              </strong>
            </div>
            <div className="wallet-kv">
              <span>Cost</span>
              <strong>$0 · no real money</strong>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={onCreate}
              disabled={Boolean(busy)}
            >
              {busyWallet ? "Creating wallet…" : "Create demo wallet"}
            </button>
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
            <p className="wallet-card-fine">
              One click does both steps: Friendbot, then the KUSD faucet. The
              secret never leaves your browser unsigned.
            </p>
          </div>
        ) : (
          <div className="wallet-active">
            <div className="wallet-head">
              <div>
                <p className="wallet-label">
                  DEMO WALLET <LabelBadge label="STAND-IN" />
                </p>
                <button
                  type="button"
                  className="address-chip mono"
                  onClick={onCopy}
                  title="Copy wallet address"
                >
                  {shortAddress(wallet.publicKey)}
                  <span>{copied ? "copied" : "copy"}</span>
                </button>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={onReset}
                disabled={Boolean(busy)}
              >
                Reset
              </button>
            </div>

            <div className="wallet-balance">
              <span className="tiny-label">KUSD balance · test dollars</span>
              <span className="wallet-balance-num mono">
                {hasBalance ? formatKusd(balance, 2) : "…"}
              </span>
              <span className="wallet-balance-sub mono">
                7 decimals · faucet gives 1,000 KUSD
              </span>
            </div>

            <div className="wallet-actions">
              {enoughForFee ? (
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={onBuy}
                  disabled={Boolean(busy)}
                >
                  {busy === "buy"
                    ? "Buying cover…"
                    : "Buy 1,000 KUSD XLM demo cover"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={onFund}
                  disabled={Boolean(busy)}
                >
                  {busyWallet
                    ? "Funding wallet…"
                    : "Fund with Friendbot + 1,000 KUSD faucet"}
                </button>
              )}
              {enoughForFee && (
                <p className="wallet-card-fine">
                  Pays a {formatKusd(feeBase, 2)} fee ({formatBps(100)}{" "}
                  <LabelBadge label="PLACEHOLDER" />). The pool reserves the
                  1,000 KUSD cover. Your first claim window opens at the next
                  five-minute tick.
                </p>
              )}
            </div>

            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}

            <TxBanner tx={lastTx} kind="buy" />

            {policyList.length > 0 && (
              <div className="your-policies">
                <p className="tiny-label">Your policies</p>
                <ul>
                  {policyList.slice(0, 3).map((p) => (
                    <li key={p.id}>
                      <div className="your-policy-top">
                        <span className="mono">
                          #{p.id} · {p.code} <LabelBadge label={p.label} />
                        </span>
                        <span className={`status-chip status-${p.status.toLowerCase()}`}>
                          {p.status}
                        </span>
                      </div>
                      <p className="your-policy-meta mono">
                        {formatKusd(p.cover, 0)} cover · bought{" "}
                        {formatUtcTime(p.boughtAt)} UTC · first window{" "}
                        {formatUtcTime(p.eligibleFrom)} UTC
                      </p>
                      <p className="your-policy-meta">
                        Term ends {formatUtcDateTime(p.endsAt)}. The keeper
                        never auto-claims demo policies — keep the claim
                        deadline {formatUtcTime(p.claimDeadline)} UTC in mind.
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="wallet-card-fine">
              This is a testnet wallet generated in this tab. It holds no real
              value and is not secured for production use.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function AppSkeleton() {
  return (
    <div className="app-skeleton" aria-label="Loading live testnet state">
      <div className="app-market-grid">
        {[0, 1, 2].map((i) => (
          <article className="market-card market-skeleton" key={i}>
            <div className="skeleton skeleton-title" />
            <div className="skeleton skeleton-price" />
            <div className="skeleton skeleton-lane" />
            <div className="skeleton skeleton-line" />
          </article>
        ))}
      </div>
      <div className="action-grid">
        {[0, 1].map((i) => (
          <article className="action-card market-skeleton" key={i}>
            <div className="skeleton skeleton-title" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-lane" />
            <div className="skeleton skeleton-line" />
          </article>
        ))}
      </div>
      <p className="loading-note mono">Reading live testnet state…</p>
    </div>
  );
}

export default function KleepApp() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [walletReady, setWalletReady] = useState(false);
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [payoutResult, setPayoutResult] = useState(null);
  const [cheatResult, setCheatResult] = useState(null);
  const [lastTx, setLastTx] = useState(null);
  const [copied, setCopied] = useState(false);
  const [visitorId, setVisitorId] = useState(null);
  const [skipPolicyIds, setSkipPolicyIds] = useState([]);
  const [claimedPayout, setClaimedPayout] = useState(null);
  const [claimFlow, setClaimFlow] = useState(null);
  const lastHashScrollRef = useRef(null);

  const fetchState = useCallback(
    async (address, visitor, skip) => {
      const params = new URLSearchParams();
      if (address) params.set("address", address);
      if (visitor) params.set("visitor", visitor);
      if (skip?.length) params.set("skip", skip.join(","));
      const query = params.toString();
      const response = await fetch(`/api/state${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });
      let json;
      try {
        json = await response.json();
      } catch {
        throw new Error("The state endpoint sent an unreadable response.");
      }
      if (!response.ok) {
        throw new Error(json?.error ?? "Could not load live testnet state.");
      }
      return json;
    },
    [],
  );

  const refresh = useCallback(
    async (fresh = false, addressOverride = undefined) => {
      const target =
        addressOverride === undefined ? wallet?.publicKey ?? null : addressOverride;
      if (fresh) setRefreshing(true);
      try {
        const data = await fetchState(target, visitorId, skipPolicyIds);
        setState(data);
        setError(null);
        return data;
      } catch (err) {
        setError(err?.message ?? "Could not load live testnet state.");
        return null;
      } finally {
        setLoading(false);
        if (fresh) setRefreshing(false);
      }
    },
    [fetchState, wallet?.publicKey, visitorId, skipPolicyIds],
  );

  // Restore the tab-scoped demo wallet, visitor id, and any claim record once
  // on mount.
  useEffect(() => {
    const stored = readStoredWallet();
    if (stored) setWallet(stored);
    setVisitorId(readOrCreateVisitorId());
    setClaimedPayout(readClaimedPayout());
    setWalletReady(true);
  }, []);

  // Poll live chain state every 15 seconds.
  useEffect(() => {
    refresh();
    const timer = setInterval(() => refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  // Deep links from the landing page (/app#payout, /app#cheat, /app#wallet)
  // must wait until the async state has rendered the target card, otherwise
  // the browser jumps before the element exists.
  useEffect(() => {
    function scrollToHash() {
      const hash = window.location.hash;
      if (!hash) return;
      if (lastHashScrollRef.current === hash) return;
      const id = decodeURIComponent(hash.slice(1));
      if (!["payout", "cheat", "wallet"].includes(id)) return;
      const el = document.getElementById(id);
      if (!el) return;
      lastHashScrollRef.current = hash;
      window.setTimeout(() => {
        document
          .getElementById(id)
          ?.scrollIntoView({ behavior: "auto", block: "start" });
      }, 120);
    }
    if (state) scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, [state]);

  const payoutPolicyId = state?.demo?.payout?.policyId ?? null;
  const cheatPolicyId = state?.cheat?.policyId ?? null;

  useEffect(() => {
    setPayoutResult(null);
    setClaimFlow((prev) =>
      prev?.status === "error" || prev?.status === "none" ? prev : null,
    );
  }, [payoutPolicyId]);

  useEffect(() => {
    setCheatResult(null);
  }, [cheatPolicyId]);

  const demoMarket = useMemo(
    () => state?.markets?.find((m) => m.id === state?.demo?.marketId) ?? null,
    [state],
  );
  const feeBase = useMemo(() => {
    const cover = BigInt(state?.constants?.demoCover ?? "0");
    const bps = BigInt(demoMarket?.feeBps ?? 0);
    return (cover * bps) / 10_000n;
  }, [state, demoMarket]);

  const walletBalance =
    wallet && state?.account?.address === wallet.publicKey
      ? state.account.kusd
      : null;

  async function handleCreateWallet() {
    if (busy) return;
    setActionError(null);
    setBusy("wallet");
    let newWallet = null;
    try {
      const { Keypair } = await import("@stellar/stellar-sdk");
      const pair = Keypair.random();
      newWallet = { publicKey: pair.publicKey(), secret: pair.secret() };
      setWallet(newWallet);
      saveWallet(newWallet);
      await fundAndFaucet(newWallet);
    } catch (err) {
      setActionError(
        err?.message ?? "Could not create and fund the demo wallet. Try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function fundAndFaucet(walletArg) {
    const fund = await postJson("/api/wallet/fund", {
      address: walletArg.publicKey,
    });
    if (!fund.ok) {
      throw new Error(fund.error ?? "Friendbot could not fund the wallet.");
    }

    let prepared = null;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      prepared = await postJson("/api/prepare", {
        action: "faucet",
        source: walletArg.publicKey,
      });
      if (prepared.ok) break;
      // Friendbot and RPC can take a ledger to agree that the account exists.
      if (prepared.code != null || prepared.name === "NetworkError") {
        throw new Error(prepared.message ?? prepared.error ?? "Faucet failed.");
      }
      await sleep(1500);
    }
    if (!prepared?.ok) {
      throw new Error(
        prepared?.message ??
          prepared?.error ??
          "Could not prepare the KUSD faucet transaction.",
      );
    }

    const signed = await signXdr(walletArg, prepared.xdr);
    const submitted = await postJson("/api/submit", { xdr: signed });
    if (!submitted.ok) {
      throw new Error(
        submitted.error ?? submitted.message ?? "The faucet transaction failed.",
      );
    }
    await refresh(true, walletArg.publicKey);
  }

  async function handleFundExisting() {
    if (!wallet || busy) return;
    setActionError(null);
    setBusy("wallet");
    try {
      await fundAndFaucet(wallet);
    } catch (err) {
      setActionError(err?.message ?? "Could not fund the wallet.");
    } finally {
      setBusy(null);
    }
  }

  async function sendPrepared(walletArg, payload) {
    const prepared = await postJson("/api/prepare", {
      ...payload,
      source: walletArg.publicKey,
    });
    if (!prepared.ok) return prepared;
    let signed;
    try {
      signed = await signXdr(walletArg, prepared.xdr);
    } catch (err) {
      return {
        ok: false,
        error: `Could not sign the transaction: ${err?.message ?? err}`,
      };
    }
    return postJson("/api/submit", { xdr: signed });
  }

  async function handleBuyCover() {
    if (!wallet || busy) return;
    setActionError(null);
    setBusy("buy");
    try {
      const result = await sendPrepared(wallet, { action: "buy_demo_cover" });
      if (!result.ok) {
        setActionError(
          result.message
            ? `${result.message}${result.raw ? ` — ${result.raw}` : ""}`
            : result.error ?? "Could not buy demo cover.",
        );
        return;
      }
      setLastTx({
        kind: "buy",
        hash: result.hash,
        value: result.value ?? null,
        at: Date.now(),
      });
      await refresh(true, wallet.publicKey);
    } catch (err) {
      setActionError(err?.message ?? "Could not buy demo cover.");
    } finally {
      setBusy(null);
    }
  }

  function handleResetWallet() {
    if (busy) return;
    clearWallet();
    setWallet(null);
    setActionError(null);
    setCopied(false);
    refresh(true, null);
  }

  async function handleCopy() {
    if (!wallet) return;
    try {
      await navigator.clipboard.writeText(wallet.publicKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setActionError("Clipboard copy failed. Select the address manually.");
    }
  }

  async function handlePayoutSim() {
    const card = state?.demo?.payout;
    if (!card || busy) return;
    setBusy("payout-sim");
    setActionError(null);
    const result = await postJson("/api/simulate-claim", {
      policyId: card.policyId,
      windowStart: card.windowStart,
    });
    setPayoutResult({
      ...result,
      policyId: card.policyId,
      windowStart: card.windowStart,
    });
    setBusy(null);
    if (!result.ok && result.name === "AlreadyPaid") {
      refresh(false);
    }
  }

  async function handleTryPayout() {
    if (!state || busy || claimedPayout) return;
    const visitor = visitorId ?? readOrCreateVisitorId();
    setBusy("payout-key");
    setActionError(null);
    setPayoutResult(null);
    setClaimFlow({
      status: "working",
      message:
        "Finding a ripe XLM demo policy and handing you its throwaway owner key…",
    });

    async function run(attempt, skipped) {
      const assignment = await postJson("/api/payout", {
        visitor,
        skip: skipped,
      });

      if (!assignment.ok || !assignment.policy) {
        setBusy(null);
        const reason = assignment.reason ?? "no-ripe";
        const isNone = ["no-ripe", "no-key", "none-left"].includes(reason);
        setClaimFlow({
          status: isNone ? "none" : "error",
          reason,
          message:
            assignment.message ??
            assignment.error ??
            "No ripe demo policy is available to claim right now.",
        });
        // If no unclaimed keyed policy is left, show the read-only simulation
        // on whatever ripe demo card the page is showing.
        const fallback = state?.demo?.payout;
        if (fallback) {
          setBusy("payout-sim");
          const sim = await postJson("/api/simulate-claim", {
            policyId: fallback.policyId,
            windowStart: fallback.windowStart,
          });
          setPayoutResult({
            ...sim,
            policyId: fallback.policyId,
            windowStart: fallback.windowStart,
            fallback: true,
          });
          setBusy(null);
        }
        return;
      }

      const policy = assignment.policy;
      const skipPolicy = (id) => {
        const next = skipped.includes(id) ? skipped : [...skipped, id];
        setSkipPolicyIds(next);
        return next;
      };

      setClaimFlow({
        status: "working",
        message: `Got the throwaway key for policy #${policy.policyId}. Preparing the claim…`,
      });

      let prepared;
      try {
        prepared = await postJson("/api/prepare", {
          action: "claim",
          source: policy.owner,
          policyId: policy.policyId,
          windowStart: policy.windowStart,
        });
      } catch (err) {
        prepared = { ok: false, name: "NetworkError", message: String(err) };
      }

      if (!prepared.ok) {
        const messageText = String(
          prepared.message ?? prepared.error ?? prepared.raw ?? "",
        );
        const alreadyGone =
          prepared.code === 7 ||
          prepared.name === "AlreadyPaid" ||
          /AlreadyPaid|Error\(Contract, #7\)/i.test(messageText);
        if (alreadyGone && attempt < 5) {
          const next = skipPolicy(policy.policyId);
          setClaimFlow({
            status: "working",
            message: `Policy #${policy.policyId} was already claimed. Trying the next ripe demo policy…`,
          });
          return run(attempt + 1, next);
        }
        setBusy(null);
        setClaimFlow({
          status: "error",
          policyId: policy.policyId,
          message:
            prepared.message ??
            prepared.error ??
            "Could not prepare the claim transaction.",
        });
        refresh(false);
        return;
      }

      let signedXdr;
      try {
        const { Keypair, Networks, TransactionBuilder } = await import(
          "@stellar/stellar-sdk"
        );
        const signer = Keypair.fromSecret(policy.secret);
        if (signer.publicKey() !== policy.owner) {
          throw new Error("Throwaway key does not match the policy owner.");
        }
        const tx = TransactionBuilder.fromXDR(prepared.xdr, Networks.TESTNET);
        tx.sign(signer);
        signedXdr = tx.toXDR();
      } catch (err) {
        setBusy(null);
        setClaimFlow({
          status: "error",
          policyId: policy.policyId,
          message: `Could not sign the claim with the throwaway key: ${err?.message ?? err}`,
        });
        return;
      }

      setClaimFlow({
        status: "working",
        message: `Signed with the throwaway key. Sending the claim for policy #${policy.policyId} to testnet…`,
      });

      const submitted = await postJson("/api/submit", { xdr: signedXdr });
      if (!submitted.ok) {
        const messageText = String(
          `${submitted.error ?? ""} ${submitted.message ?? ""} ${submitted.raw ?? ""}`,
        );
        const alreadyGone = /AlreadyPaid|Error\(Contract, #7\)/i.test(
          messageText,
        );
        if (alreadyGone && attempt < 5) {
          const next = skipPolicy(policy.policyId);
          setClaimFlow({
            status: "working",
            message: `Policy #${policy.policyId} was claimed first. Trying the next ripe demo policy…`,
          });
          return run(attempt + 1, next);
        }
        setBusy(null);
        setClaimFlow({
          status: "error",
          policyId: policy.policyId,
          message:
            submitted.error ??
            submitted.message ??
            "The claim transaction failed on testnet.",
        });
        refresh(false);
        return;
      }

      let balanceAfter = policy.balanceBefore;
      try {
        const response = await fetch(
          `/api/balance?address=${encodeURIComponent(policy.owner)}`,
          { cache: "no-store" },
        );
        const json = await response.json();
        if (json?.ok) balanceAfter = json.balance;
      } catch {
        try {
          balanceAfter = (
            BigInt(policy.balanceBefore) +
            BigInt(submitted.value ?? policy.cover)
          ).toString();
        } catch {
          balanceAfter = policy.balanceBefore;
        }
      }

      const record = {
        policyId: policy.policyId,
        windowStart: policy.windowStart,
        owner: policy.owner,
        txHash: submitted.hash,
        value: submitted.value ?? policy.cover,
        balanceBefore: policy.balanceBefore,
        balanceAfter,
        at: new Date().toISOString(),
      };
      setClaimedPayout(record);
      saveClaimedPayout(record);
      setClaimFlow({ status: "success" });
      setBusy(null);
      await refresh(true);
    }

    await run(0, skipPolicyIds);
  }

  async function handleCheat() {
    const card = state?.cheat;
    if (!card || card.error || busy) return;
    setBusy("cheat");
    setActionError(null);
    const result = await postJson("/api/simulate-claim", {
      policyId: card.policyId,
      windowStart: card.windowStart,
    });
    setCheatResult({
      ...result,
      policyId: card.policyId,
      windowStart: card.windowStart,
    });
    setBusy(null);
  }

  return (
    <div className="app-shell">
      <div className="status-bar">
        <div className="container status-inner">
          <div className="status-left">
            <span className="live-pill live-pill-dark">
              <span className="pulse-dot" /> STELLAR TESTNET
            </span>
            <span className="mono status-text">
              {state
                ? `Ledger #${state.ledger.sequence} · chain time ${formatUtcClock(state.ledger.closeTime)} UTC`
                : "Connecting to testnet…"}
            </span>
          </div>
          <div className="status-right">
            <span className="status-labels">
              Reflector prices REAL · KUSD STAND-IN
            </span>
            <button
              type="button"
              className="status-refresh"
              onClick={() => refresh(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      <div className="container app-container">
        <section className="app-intro">
          <div className="app-intro-copy">
            <p className="eyebrow">Live testnet demo · no real money</p>
            <h1>Two ways to see the rules work.</h1>
            <p className="app-lede">
              Run a payout on a ripe XLM demo policy with its throwaway owner
              key, then try to cheat a healthy USDC policy with the same
              on-chain function. No sign-up, no extension, no funded wallet.
            </p>
          </div>
          <div className="intro-labels" aria-label="Truth labels">
            <LabelBadge label="REAL" title="Reflector prices and contract rules" />
            <LabelBadge label="DEMO" title="XLM demo market" />
            <LabelBadge label="STAND-IN" title="KUSD test dollar and testnet accounts" />
            <LabelBadge label="PLACEHOLDER" title="Fee rates" />
          </div>
        </section>

        {error && state && (
          <p className="inline-error inline-error-top" role="status">
            {error} Showing the last good read.
          </p>
        )}

        {!state && loading && <AppSkeleton />}

        {!state && !loading && error && (
          <div className="state-error">
            <p className="result-big">Testnet did not answer.</p>
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => refresh(true)}
            >
              Try again
            </button>
          </div>
        )}

        {state && (
          <>
            <section className="markets-section" aria-labelledby="markets-title">
              <div className="section-bar">
                <h2 id="markets-title">Live prices vs. floors</h2>
                <span className="section-bar-note">
                  Polled every 15s · green marker = below floor
                </span>
              </div>
              <div className="app-market-grid">
                {state.markets.map((market) => (
                  <MarketCard key={market.id} market={market} />
                ))}
              </div>
            </section>

            <section className="actions-section" aria-labelledby="actions-title">
              <div className="section-bar section-bar-wrap">
                <h2 id="actions-title">The two tests</h2>
                <ReadingsLegend />
              </div>
              <div className="action-grid">
                <PayoutCard
                  state={state}
                  card={state.demo.payout}
                  busy={busy}
                  result={payoutResult}
                  claimedPayout={claimedPayout}
                  claimFlow={claimFlow}
                  onSimulate={handlePayoutSim}
                  onTryPayout={handleTryPayout}
                />
                <CheatCard
                  card={state.cheat}
                  busy={busy}
                  result={cheatResult}
                  onCheat={handleCheat}
                />
              </div>
              <div className="demo-pool-note">
                <span className="pulse-dot" />
                <span>
                  <strong>{state.demo.ripeCount} ripe</strong> of{" "}
                  {state.demo.activeCount} active XLM demo policies. The keeper
                  targets {state.demo.targetActive} active so at least{" "}
                  {state.demo.minRipe} stay ripe, claims qualifying USDT/USDC
                  policies, and never auto-claims demo policies.
                </span>
              </div>
            </section>

            <WalletSection
              wallet={wallet}
              walletReady={walletReady}
              balance={walletBalance}
              busy={busy}
              error={actionError}
              policyList={state.yourPolicies ?? []}
              copied={copied}
              lastTx={lastTx}
              feeBase={feeBase}
              onCreate={handleCreateWallet}
              onFund={handleFundExisting}
              onBuy={handleBuyCover}
              onReset={handleResetWallet}
              onCopy={handleCopy}
            />

            <section className="app-rules-recap">
              <div>
                <p className="eyebrow">Rules in one breath</p>
                <h2>10 ticks. 8 found. Every one below floor.</h2>
              </div>
              <p className="app-rules-text">
                A window is ten aligned 5-minute Reflector ticks. It must start
                at or after <code>eligible_from</code>, end inside the policy
                term, and be claimed within six hours of term end. Missing ticks
                do not count as breaches. A single found reading at or above the
                floor blocks the payout. Real USDT/USDC policies wait 24 hours
                after buying, and their buy is rejected with{" "}
                <code>PriceShaky</code> if any of the last ten readings is below
                $0.995 or fewer than eight exist. Claim pays the owner; release
                returns unclaimed cover to the pool.
              </p>
              <div className="app-rule-links">
                <a
                  href={`${REPO_URL}/blob/main/docs/REAL_VS_MOCKED.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Real vs stand-in ↗
                </a>
                <a
                  href={`${REPO_URL}/blob/main/docs/EVIDENCE.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Evidence ↗
                </a>
                <a
                  href={`${EXPLORER}/contract/${KLEEP_ID}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Contract ↗
                </a>
              </div>
            </section>

            <section className="contract-strip" aria-label="Contract and oracle addresses">
              <div>
                <span className="tiny-label">Kleep contract</span>
                <a
                  className="mono"
                  href={`${EXPLORER}/contract/${KLEEP_ID}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {shortAddress(KLEEP_ID)} ↗
                </a>
              </div>
              <div>
                <span className="tiny-label">Reflector oracle</span>
                <a
                  className="mono"
                  href={`${EXPLORER}/contract/${ORACLE_ID}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {shortAddress(ORACLE_ID)} ↗
                </a>
              </div>
              <div>
                <span className="tiny-label">KUSD test dollar</span>
                <a
                  className="mono"
                  href={`${EXPLORER}/contract/${KUSD_ID}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {shortAddress(KUSD_ID)} ↗
                </a>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
