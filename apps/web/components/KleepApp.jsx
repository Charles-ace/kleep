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
              ? "XLM demo market · floor set above the real price"
              : "Digital dollar · 24h wait · 8-day term"}
          </p>
        </div>
        <LabelBadge label={market.label} />
      </header>
      <div className="market-numbers">
        <div>
          <span className="tiny-label">Price now</span>
          <span className="market-price mono">
            {spot === null ? "—" : formatUsd(spot, 4)}
          </span>
          {market.latestPrice && (
            <span className="price-stamp mono">
              reading {formatUtcTime(market.latestPrice.timestamp)} UTC
            </span>
          )}
        </div>
        <div className="market-floor-num">
          <span className="tiny-label">Payout floor</span>
          <span className="mono">
            {formatUsd(priceFromRaw(market.floor), 2)}
          </span>
          <span className="price-stamp mono">fixed at creation</span>
        </div>
      </div>
      <FloorLane floorRaw={market.floor} priceRaw={market.latestPrice?.price ?? null} />
      <dl className="app-market-terms">
        <div>
          <dt>Wait after buy</dt>
          <dd>{formatDuration(market.waitingTime)}</dd>
        </div>
        <div>
          <dt>Cover runs</dt>
          <dd>{durationLabel(market.coverLength)}</dd>
        </div>
        <div>
          <dt>Upfront fee</dt>
          <dd>
            {formatBps(market.feeBps)}{" "}
            <LabelBadge label="PLACEHOLDER" title="Fee rate is a placeholder" />
          </dd>
        </div>
      </dl>
      <p className="pool-line">
        <span>
          Pool: <strong>{formatKusd(market.pool.free, 0)}</strong> free
        </span>
        <span>
          <strong>{formatKusd(market.pool.reserved, 0)}</strong> set aside for
          payouts
        </span>
        <LabelBadge label="STAND-IN" title="KUSD is play money" />
      </p>
      {market.isDemo && (
        <p className="market-note">
          <strong>DEMO:</strong> <code>is_demo = true</code> immutable flag sets
          floor above spot and skips the buy-time <code>AlreadyBelowFloor</code>{" "}
          and real-market <code>PriceShaky</code> checks only; stale-price,
          solvency, and all 7 on-chain claim rules are identical to real
          markets.
        </p>
      )}
    </article>
  );
}

function ResultPanel({ result, idleText, successTitle, successDetail, rejectTitle }) {
  if (!result) {
    return (
      <div className="result-panel result-idle" aria-live="polite">
        <p className="result-kicker">WHAT THE CONTRACT SAYS</p>
        <p className="result-idle-text">{idleText}</p>
      </div>
    );
  }
  if (result.ok) {
    return (
      <div className="result-panel result-pass" aria-live="polite">
        <p className="result-kicker">WHAT THE CONTRACT SAYS · SIMULATION</p>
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
        {isContractRejection
          ? "WHAT THE CONTRACT SAYS · SIMULATION"
          : "COULD NOT CHECK"}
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
      ? `Testnet claim confirmed · ${tx.value ? formatKusd(tx.value, 0) : "cover"} paid to the throwaway key`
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
        <p className="result-kicker">
          REAL TESTNET CLAIM · YOUR THROWAWAY KEY
        </p>
        <p className="result-big">
          PAID {formatKusd(claimedPayout.value, 0)} to your key
        </p>
        <p className="result-detail">
          Policy #{claimedPayout.policyId}: the throwaway owner&apos;s balance
          rose from {formatKusd(claimedPayout.balanceBefore, 2)} to{" "}
          {formatKusd(claimedPayout.balanceAfter, 2)}. Your browser signed and
          sent the claim itself; the keeper never claims demo policies. This is
          testnet play money.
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
        <p className="result-kicker">NONE LEFT TO HAND OUT RIGHT NOW</p>
        <p className="result-big">No demo payout is ready to hand out.</p>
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
          Run the read-only payout check instead, or try again once the next
          demo policy is ready to pay. A fresh demo policy needs about 45
          minutes of price readings. No real money is involved.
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
            <p className="action-kicker">CARD 01 · DEMO PAYOUT TEST</p>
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
            No XLM demo policy is ready to pay right now. The keeper keeps{" "}
            {TARGET_ACTIVE_DEMO} active demo policies so at least{" "}
            {MIN_RIPE_DEMO} are always ready; a new one needs about 45 minutes
            of price readings first.
          </p>
          <p className="mono">preparing the next demo policy…</p>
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
          <p className="action-kicker">CARD 01 · DEMO PAYOUT TEST</p>
          <h3>Try the payout</h3>
        </div>
        <LabelBadge label="DEMO" />
      </header>
      <p className="action-sub">
        A demo policy that is ready to pay: its 45-minute claim window has
        finished inside the policy&apos;s term, and every live XLM price
        reading is below the {floorUsd} floor. Press{" "}
        <strong>Try the payout</strong> and this browser gets the policy&apos;s
        throwaway testnet key; you then sign and send the claim yourself and
        watch that account&apos;s play-money balance rise. Prefer not to touch
        a key? Run the read-only check below.
      </p>

      <dl className="action-metrics">
        <div>
          <dt>Policy</dt>
          <dd className="mono">#{card.policyId}</dd>
        </div>
        <div>
          <dt>Window checked</dt>
          <dd className="mono">{formatWindow(card.windowStart)}</dd>
        </div>
        <div>
          <dt>Cover (payout)</dt>
          <dd className="mono">
            {formatKusd(card.cover, 0)} <LabelBadge label="STAND-IN" />
          </dd>
        </div>
      </dl>

      <div className="readings-wrap">
        <div className="readings-head">
          <span className="tiny-label">10 readings · 5 minutes apart</span>
          <span className="readings-count mono">
            {card.found}/10 found · {card.missing} missing
          </span>
        </div>
        <ReadingsGrid
          readings={card.readings}
          label={`Ten live XLM price readings for demo policy ${card.policyId}; every recorded reading is below the ${floorUsd} floor`}
        />
        <div className="readings-summary">
          <span className="summary-ok">
            Every recorded reading is below {floorUsd}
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
        idleText="Run the read-only payout check to ask the live contract what a claim would return. This is a simulation — no wallet, no fee, nothing changes on testnet. A claim pays the full cover only if at least 8 of the 10 readings exist and every recorded reading is below the floor."
        successTitle={(r) => `PAY ${formatKusd(r.value, 0)}`}
        successDetail={() =>
          `All ${card.found} of 10 recorded readings are below ${floorUsd}. The contract would pay the full cover to the policy owner and mark the policy Paid.`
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
                : "No demo payout left"}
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
          No unclaimed demo policy with a throwaway key is left to hand out
          right now, so this card shows the read-only simulation. The keeper
          restocks demo policies; a fresh one needs about 45 minutes of price
          readings before it is ready to pay.
        </p>
      )}

      <p className="action-note">
        What <strong>Try the payout</strong> does: it hands this browser one
        demo policy&apos;s throwaway testnet key — never the admin, underwriter,
        keeper or KUSD issuer key — so you can send the claim yourself and
        watch that account&apos;s play-money balance rise. One claim per browser
        visitor (recorded in this browser). The keeper never claims demo
        policies, so the payout waits for a visitor. No real money.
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
            <p className="action-kicker">CARD 02 · REAL USDC REJECTION TEST</p>
            <h3>Try to cheat</h3>
          </div>
          <LabelBadge label="REAL" />
        </header>
        <div className="empty-card">
          <p>
            No real USDC policy has a finished claim window yet. Real markets
            wait 24 hours after buying, so the first finished window comes
            about 25 hours after purchase. The keeper keeps fresh USDC policies
            open and this test fills in automatically once one qualifies.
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
          <p className="action-kicker">CARD 02 · REAL USDC REJECTION TEST</p>
          <h3>Try to cheat</h3>
        </div>
        <LabelBadge label="REAL" />
      </header>
      <p className="action-sub">
        A real USDC policy whose price stayed at or above its {floorUsd} floor
        through the whole window. A payout needs every recorded reading below
        the floor, so a claim should be refused. Press the button to ask the
        live contract.
      </p>

      <dl className="action-metrics">
        <div>
          <dt>Policy</dt>
          <dd className="mono">#{card.policyId}</dd>
        </div>
        <div>
          <dt>Window checked</dt>
          <dd className="mono">{formatWindow(card.windowStart)}</dd>
        </div>
        <div>
          <dt>Cover (payout)</dt>
          <dd className="mono">
            {formatKusd(card.cover, 0)} <LabelBadge label="STAND-IN" />
          </dd>
        </div>
      </dl>

      <div className="readings-wrap readings-wrap-held">
        <div className="readings-head">
          <span className="tiny-label">10 readings · 5 minutes apart</span>
          <span className="readings-count mono">
            {card.found}/10 found · {card.missing} missing
          </span>
        </div>
        <ReadingsGrid
          readings={card.readings}
          label={`Ten live USDC price readings for policy ${card.policyId}; every recorded reading is at or above the ${floorUsd} floor`}
        />
        <div className="readings-summary readings-summary-held">
          <span className="summary-held">
            Every recorded reading is at or above {floorUsd}
          </span>
          <span className="mono">
            lowest {lowest === null ? "—" : formatUsd(lowest, 4)}
          </span>
        </div>
      </div>

      <ResultPanel
        result={result}
        idleText="Press the button to ask the live contract. This is a read-only simulation: no wallet, no fee, nothing changes. Watch it refuse a claim on a real USDC policy whose price stayed above its floor."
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
        Why it is refused: a window pays only if at least 8 of its 10
        five-minute readings exist and every recorded reading is strictly below
        the floor. One reading at or above the floor blocks the window with
        error #6, <code>PriceHeld</code>. The check runs before any money moves,
        so the policy stays open and the pool is untouched.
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
        <h2 id="wallet-title">Buy cover yourself with a free test wallet.</h2>
        <p className="wallet-lede">
          One click creates a throwaway wallet in this browser, adds free
          testnet XLM for fees from Friendbot, and gives it 1,000 KUSD of play
          money from a public faucet. No sign-up, no browser extension, no real
          funds.
        </p>
        <ol className="wallet-steps">
          <li>
            <span className="step-dot">1</span>
            <span>
              <strong>Create the wallet.</strong> It is generated in this
              browser; Friendbot sends testnet XLM to cover network fees.
            </span>
          </li>
          <li>
            <span className="step-dot">2</span>
            <span>
              <strong>Get play money.</strong> A public faucet adds 1,000 KUSD{" "}
              <LabelBadge label="STAND-IN" /> of play money.
            </span>
          </li>
          <li>
            <span className="step-dot">3</span>
            <span>
              <strong>Buy cover.</strong> Pay a 10 KUSD fee and the pool sets
              aside 1,000 KUSD of cover for a possible payout.
            </span>
          </li>
        </ol>
        <p className="wallet-fine">
          The wallet&apos;s secret stays in this tab&apos;s sessionStorage and
          disappears when the tab closes. Testnet only — never send real funds.
          Claims rely on about 21 hours of Reflector price history, and a
          payout not claimed within 6 hours of the policy ending is lost. A
          crash that is predicted more than a day ahead can still be bought
          into: the 24-hour wait only delays when a real-market policy can be
          claimed.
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
              <strong>Stellar testnet (practice network)</strong>
            </div>
            <div className="wallet-kv">
              <span>Funding</span>
              <strong>Friendbot · free testnet XLM for fees</strong>
            </div>
            <div className="wallet-kv">
              <span>Play money</span>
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
              One click does both steps: free testnet XLM for fees, then 1,000
              KUSD of play money. The wallet&apos;s secret never leaves your
              browser unsigned.
            </p>
          </div>
        ) : (
          <div className="wallet-active">
            <div className="wallet-head">
              <div>
                <p className="wallet-label">
                  TEST WALLET · PLAY MONEY <LabelBadge label="STAND-IN" />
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
              <span className="tiny-label">KUSD balance · play money</span>
              <span className="wallet-balance-num mono">
                {hasBalance ? formatKusd(balance, 2) : "…"}
              </span>
              <span className="wallet-balance-sub mono">
                Faucet gives 1,000 KUSD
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
                    : "Fund with free testnet XLM + 1,000 KUSD"}
                </button>
              )}
              {enoughForFee && (
                <p className="wallet-card-fine">
                  Pays a {formatKusd(feeBase, 2)} fee ({formatBps(100)}{" "}
                  <LabelBadge label="PLACEHOLDER" />). The pool sets aside the
                  1,000 KUSD cover for a possible payout. Your first claim
                  window starts at the next five-minute reading and finishes 45
                  minutes later.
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
                        Cover ends {formatUtcDateTime(p.endsAt)}. The keeper
                        never auto-claims demo policies — claim before{" "}
                        {formatUtcTime(p.claimDeadline)} UTC (6 hours after the
                        cover ends) or the payout is lost.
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
        "Finding a ready-to-pay demo policy and handing this browser its throwaway key…",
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
            "No ready-to-pay demo policy is available to claim right now.",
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
            message: `Policy #${policy.policyId} was already claimed. Trying the next ready demo policy…`,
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
            message: `Policy #${policy.policyId} was claimed first. Trying the next ready demo policy…`,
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
              Reflector prices REAL · KUSD play money STAND-IN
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
            <p className="eyebrow">
              Stellar testnet demo · play money only
            </p>
            <h1>Payout cover for digital dollars, live on testnet.</h1>
            <p className="app-lede">
              Kleep pays the policy owner when a digital dollar (a stablecoin
              like USDC) stays below a set price floor for a 45-minute price
              window. Below are the live prices and two quick tests.{" "}
              <strong>Try the payout</strong> gives your browser a
              ready-to-pay demo policy&apos;s throwaway key so you can send a
              real testnet claim and watch the balance rise.{" "}
              <strong>Try to cheat</strong> asks the contract to pay a real
              USDC policy that stayed above its floor — and watches it refuse.
              Everything uses play money: no sign-up, no wallet, no real funds.
            </p>
          </div>
          <div className="intro-labels" aria-label="Truth labels">
            <LabelBadge label="REAL" title="Reflector prices and contract rules" />
            <LabelBadge label="DEMO" title="XLM demo market" />
            <LabelBadge
              label="STAND-IN"
              title="KUSD play money and testnet accounts"
            />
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
                <h2 id="markets-title">Live price vs. payout floor</h2>
                <span className="section-bar-note">
                  Updates every 15s · green marker = below the floor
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
                <h2 id="actions-title">Two tests: one pays, one is refused</h2>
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
                  <strong>{state.demo.ripeCount} ready to pay</strong> of{" "}
                  {state.demo.activeCount} active XLM demo policies. The keeper
                  keeps {state.demo.targetActive} active so at least{" "}
                  {state.demo.minRipe} are always ready, claims qualifying real
                  USDT/USDC policies, and never auto-claims demo policies.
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
                <h2>Ten readings. At least eight exist. Every one below the floor.</h2>
              </div>
              <div className="app-rules-copy">
                <p className="app-rules-text">
                  A claim window is ten five-minute Reflector readings in a row
                  (45 minutes). It has to start on or after the policy&apos;s
                  eligible-from time, finish inside the policy&apos;s term,
                  and be claimed within six hours of the term ending. Missing
                  readings never count against you, but at least eight must
                  exist. Every recorded reading must be strictly below the
                  floor; one at or above blocks that window with{" "}
                  <code>PriceHeld</code>. Real USDT/USDC policies wait 24 hours
                  after buying, run for 8 days (24-hour wait + 7 protected
                  days), and reject a buy with <code>PriceShaky</code> if any
                  of the last ten readings is below $0.995 or fewer than eight
                  exist. A claim pays the policy owner; after the deadline,{" "}
                  <code>release</code> returns unclaimed cover to the pool.
                </p>
                <p className="app-rules-text">
                  Two more things to know before buying: claims rely on roughly
                  21 hours of Reflector price history, and a payout not claimed
                  within 6 hours of the term ending is lost. A crash that is
                  predicted more than a day ahead can still be bought into —
                  the 24-hour wait only delays when a policy can be claimed,
                  not whether you can buy cover today.
                </p>
              </div>
              <div className="app-rule-links">
                <a
                  href={`${REPO_URL}/blob/main/docs/REAL_VS_MOCKED.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  What&apos;s real vs play money ↗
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

            <section
              className="contract-strip"
              aria-label="Contract and price feed addresses"
            >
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
                <span className="tiny-label">Reflector price feed</span>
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
                <span className="tiny-label">KUSD play-money token</span>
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
