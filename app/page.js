import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import LiveMarkets from "@/components/LiveMarkets";
import LabelBadge from "@/components/LabelBadge";
import { REPO_URL } from "@/lib/config.js";

const EXPLORER = "https://stellar.expert/explorer/testnet";
const PAYOUT_TX =
  "ff00c97fca85ab6175ef7c08e10f4b6d5973c068bc1281dfa7670c691d0f6492";

export const metadata = {
  title: "Kleep — Sleep through the depeg",
  description:
    "Parametric downside cover for stablecoins on Stellar testnet. If Reflector prints below your floor for 8 of 10 five-minute ticks, the contract pays. Try the live payout check with no wallet.",
};

const RULES_ERRORS = [
  ["1", "NotAligned", "window_start is not a 300-second tick"],
  ["2", "TooEarly", "window starts before eligible_from"],
  ["3", "WindowNotFinished", "the tenth tick is not in the past yet"],
  ["4", "ClaimClosed", "window ends outside the term, or past the 6h deadline"],
  ["5", "NotEnoughReadings", "fewer than 8 of 10 readings exist"],
  ["6", "PriceHeld", "at least one found reading is at or above floor"],
  ["7", "AlreadyPaid", "policy is already paid or released"],
  ["8", "AlreadyBelowFloor", "real-market buy while spot is below floor"],
  ["9", "StalePrice", "newest oracle price is older than 10 minutes"],
  ["10", "PoolShort", "free pool cannot reserve the cover or cover withdrawal"],
  ["11", "PriceShaky", "real-market buy when any of the last ten ticks is below $0.995, or fewer than eight exist"],
];

export default function LandingPage() {
  return (
    <div className="page landing">
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow-pill">
                <span className="pulse-dot" />
                Stellar testnet · live contract · no real money
              </p>
              <h1>
                Sleep through
                <br />
                the <span className="hl">depeg.</span>
              </h1>
              <p className="hero-lede">
                <strong>Stablecoin downside cover that pays when the peg breaks.</strong>{" "}
                Pick a floor. If Reflector prints below it for 8 of 10
                five-minute ticks, the contract pays the full cover. If the floor
                holds, the premium is gone.
              </p>
              <div className="hero-ctas">
                <Link className="btn btn-primary btn-lg" href="/app#payout">
                  Run the free payout check <span aria-hidden="true">→</span>
                </Link>
                <a className="btn btn-outline btn-lg" href="#live">
                  See live floors
                </a>
              </div>
              <p className="hero-cta-note">
                No sign-up · no wallet needed · under 2 minutes. Both tests are
                live contract simulations.
              </p>
              <ul className="proof-pills" aria-label="Proof points">
                <li>
                  <strong className="mono">21/21</strong> contract tests pass
                </li>
                <li>
                  <strong className="mono">8/10</strong> ticks below floor
                  triggers payout
                </li>
                <li>
                  <strong className="mono">0</strong> mock prices deployed
                </li>
              </ul>
            </div>

            <div className="hero-art">
              <div className="specimen-wrap">
                <div className="specimen-back" aria-hidden="true" />
                <article
                  className="policy-ticket specimen payout-receipt"
                  aria-label="Real testnet payout receipt: XLM demo policy 1 paid 1,000 KUSD"
                >
                  <header className="ticket-top">
                    <span className="ticket-kicker">
                      LIVE TESTNET PAYOUT RECEIPT
                    </span>
                    <span className="receipt-badges">
                      <LabelBadge label="DEMO" />
                      <LabelBadge label="REAL" />
                    </span>
                  </header>
                  <div className="receipt-headline">
                    <div>
                      <div className="ticket-asset">
                        <span className="ticket-symbol">XLM</span>
                        <span className="ticket-state">
                          policy #1 · 10/10 ticks below floor
                        </span>
                      </div>
                      <div className="ticket-floor">
                        <span className="tiny-label">Paid to policy owner</span>
                        <span className="ticket-big mono">
                          1,000{" "}
                          <span className="receipt-unit">KUSD</span>
                        </span>
                      </div>
                    </div>
                    <span className="paid-stamp" aria-hidden="true">
                      PAID
                    </span>
                  </div>
                  <div className="ticket-perf" aria-hidden="true" />
                  <dl className="ticket-rows">
                    <div>
                      <dt>Floor</dt>
                      <dd>
                        $0.50 <LabelBadge label="DEMO" />
                      </dd>
                    </div>
                    <div>
                      <dt>Highest found tick</dt>
                      <dd>$0.11328 · below floor</dd>
                    </div>
                    <div>
                      <dt>Readings</dt>
                      <dd>10 of 10 found</dd>
                    </div>
                    <div>
                      <dt>Payout token</dt>
                      <dd>
                        1,000 KUSD <LabelBadge label="STAND-IN" />
                      </dd>
                    </div>
                    <div>
                      <dt>Execution</dt>
                      <dd>Stellar testnet</dd>
                    </div>
                  </dl>
                  <footer className="ticket-foot receipt-foot">
                    <a
                      className="receipt-link"
                      href={`${EXPLORER}/tx/${PAYOUT_TX}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      TX ff00c97f…0f6492 · view ↗
                    </a>
                    <span className="ticket-no">POLICY #1</span>
                  </footer>
                </article>
                <div className="specimen-note" aria-hidden="true">
                  <span className="specimen-note-dot" />
                  <span>
                    PAYOUT = 8 OF 10 TICKS
                    <br />
                    BELOW FLOOR
                  </span>
                </div>
              </div>
              <p className="hero-art-caption">
                A real paid testnet policy on the XLM <strong>DEMO</strong>{" "}
                market (floor set above spot on purpose).{" "}
                <a
                  href={`${EXPLORER}/tx/${PAYOUT_TX}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Verify the transaction ↗
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* Proof band */}
        <section className="proof-band" aria-label="Kleep proof points">
          <div className="container proof-grid">
            <div className="proof-stat">
              <span className="proof-num mono">21/21</span>
              <span className="proof-unit">tests passing</span>
              <p>All 13 break tests, payout, release, auth and demo rules.</p>
            </div>
            <div className="proof-stat">
              <span className="proof-num mono">8/10</span>
              <span className="proof-unit">ticks below floor</span>
              <p>
                Every found reading must be below floor. Missing ticks do not
                count as breaches.
              </p>
            </div>
            <div className="proof-stat">
              <span className="proof-num mono">6h</span>
              <span className="proof-unit">to claim after term</span>
              <p>
                After that, a payout not claimed is lost. Unclaimed cover returns
                to the pool.
              </p>
            </div>
            <div className="proof-stat">
              <span className="proof-num mono">0</span>
              <span className="proof-unit">mock prices deployed</span>
              <p>
                Only Reflector. The stub oracle lives inside the test suite, not
                the deployed WASM.
              </p>
            </div>
          </div>
        </section>

        {/* Live strip */}
        <section className="section live-section" id="live">
          <div className="container">
            <LiveMarkets />
            <div className="live-cta-row">
              <p>
                <strong>The oracle is printing right now.</strong> See what the
                live contract would pay on a ripe demo policy — no wallet, no
                fee, no state change.
              </p>
              <Link className="btn btn-primary" href="/app#payout">
                Run the free payout check <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Two tests */}
        <section className="section try-section" id="try">
          <div className="container">
            <div className="section-head section-head-row">
              <div>
                <p className="eyebrow">60-second proof</p>
                <h2>Do both sides of the contract.</h2>
              </div>
              <p className="section-lede">
                Two buttons, no wallet, no fee. Each calls the deployed Kleep
                contract as a free simulation against live Reflector data.
              </p>
            </div>

            <div className="try-grid">
              <article className="try-card try-card-pay">
                <header className="try-card-head">
                  <span className="mono try-kicker">TEST 01 · PAYOUT</span>
                  <LabelBadge label="DEMO" />
                </header>
                <div className="try-result">
                  <span className="try-result-label mono">What you will see</span>
                  <span className="try-result-value mono">
                    PAY 1,000 KUSD
                  </span>
                </div>
                <h3>Watch a ripe demo policy pay.</h3>
                <p>
                  Ten XLM readings, every one below the $0.50 demo floor. Ask
                  the live contract what <code>claim</code> returns.
                </p>
                <ul className="try-list">
                  <li>10/10 readings below floor</li>
                  <li>Full 1,000 KUSD cover · STAND-IN token</li>
                  <li>Free simulation · no wallet or fee</li>
                </ul>
                <Link className="btn btn-primary btn-lg try-btn" href="/app#payout">
                  Run the payout check <span aria-hidden="true">→</span>
                </Link>
              </article>

              <article className="try-card try-card-cheat">
                <header className="try-card-head">
                  <span className="mono try-kicker">TEST 02 · REJECTION</span>
                  <LabelBadge label="REAL" />
                </header>
                <div className="try-result try-result-held">
                  <span className="try-result-label mono">What you will see</span>
                  <span className="try-result-value mono">
                    REJECTED · PriceHeld (#6)
                  </span>
                </div>
                <h3>Try to cheat a healthy policy.</h3>
                <p>
                  A real USDC policy that held above its $0.98 floor. Ask the
                  contract to pay anyway and watch it refuse.
                </p>
                <ul className="try-list">
                  <li>Every found reading at or above $0.98</li>
                  <li>
                    Contract error <code>PriceHeld (#6)</code>, checked before
                    any money moves
                  </li>
                  <li>Free simulation · policy stays Open</li>
                </ul>
                <Link className="btn btn-cheat btn-lg try-btn" href="/app#cheat">
                  Try to cheat <span aria-hidden="true">→</span>
                </Link>
              </article>
            </div>

            <div className="try-after">
              <p>
                <strong>Want to go further?</strong> One click creates a
                throwaway testnet wallet, funds it with test money, and buys
                1,000 KUSD of XLM demo cover.
              </p>
              <Link className="text-link" href="/app#wallet">
                Get the demo wallet <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="section how-section" id="how">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2>A payout is arithmetic on public ticks.</h2>
              <p className="section-lede">
                No claims adjuster. No discretion. The market fixes its terms
                once; the oracle supplies the facts; the contract does the rest.
              </p>
            </div>
            <div className="steps-grid">
              <article className="step-card">
                <span className="step-num mono">01</span>
                <h3>Pick a market with a fixed floor.</h3>
                <p>
                  Asset, floor, fee, waiting time and term are locked when the
                  market is created. Real USDT/USDC markets lock a 24-hour wait
                  after buying and refuse a purchase if spot is below floor, the
                  newest price is stale, any of the last ten ticks is below
                  $0.995 (with at least 8 present), or the pool cannot reserve
                  the cover.
                </p>
                <p className="step-aside">
                  The XLM demo market keeps its own rules: its floor is set
                  above spot, waiting is next tick, and it is exempt from the
                  buy-time <code>AlreadyBelowFloor</code> and{" "}
                  <code>PriceShaky</code> checks.
                </p>
              </article>
              <article className="step-card">
                <span className="step-num mono">02</span>
                <h3>Reflector prints ten ticks.</h3>
                <p>
                  A claim window is ten aligned five-minute ticks. It must start
                  at or after the policy&apos;s first eligible tick (after the
                  24-hour waiting time on real markets, next tick on the demo
                  market), finish inside the term, and have at least 8 of 10
                  readings present.
                </p>
                <p className="step-aside">
                  A missing reading is not a breach. It simply does not count
                  toward the required eight.
                </p>
              </article>
              <article className="step-card">
                <span className="step-num mono">03</span>
                <h3>Anyone claims. The owner gets paid.</h3>
                <p>
                  Every found reading must be below floor. Then the contract
                  moves the full cover to the policy owner, once. Claim within
                  six hours of the term ending.
                </p>
                <p className="step-aside">
                  One reading at or above floor blocks the window with{" "}
                  <code>PriceHeld</code>. A second claim is rejected.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Rules */}
        <section className="section rules-section dark-section" id="rules">
          <div className="container">
            <div className="section-head section-head-light">
              <p className="eyebrow eyebrow-light">The rulebook</p>
              <h2>The rules are the product.</h2>
              <p className="section-lede">
                No upgrade path. No admin setter for the oracle. No way to move
                reserved money. Eleven named errors, all tested against the
                deployed logic.
              </p>
            </div>

            <div className="rules-note">
              <span className="mono">BEFORE YOU BUY</span>
              <p>
                Claims depend on Reflector oracle price history: the 24-hour
                XLM demo market rests on roughly 21 hours of history after its
                first eligible ticks, and real markets use the same ten-tick
                rule over a 7-day term after a 24-hour wait. A payout not claimed
                before the 6-hour deadline is lost; its reserved cover returns
                to the pool.
              </p>
            </div>

            <div className="rules-grid">
              <article className="rule-card">
                <span className="rule-tag mono">BUY</span>
                <h3>Four gates</h3>
                <ul className="rule-list">
                  <li>
                    <code>StalePrice</code> if the newest price is older than
                    10 minutes.
                  </li>
                  <li>
                    <code>AlreadyBelowFloor</code> if spot is already below
                    floor — real markets only.
                  </li>
                  <li>
                    <code>PriceShaky</code> if any of the last ten ticks is
                    below $0.995, or fewer than eight exist — real USDT/USDC
                    only.
                  </li>
                  <li>
                    <code>PoolShort</code> if free money cannot reserve the
                    full cover.
                  </li>
                </ul>
              </article>
              <article className="rule-card">
                <span className="rule-tag mono">WINDOW</span>
                <h3>Five checks</h3>
                <ul className="rule-list">
                  <li>
                    <code>NotAligned</code>: window start is not a 300-second
                    tick.
                  </li>
                  <li>
                    <code>TooEarly</code>: window starts before{" "}
                    <code>eligible_from</code> — including any window in the
                    first 24 hours after a real-market purchase.
                  </li>
                  <li>
                    <code>WindowNotFinished</code>: the tenth tick is not in
                    the past yet.
                  </li>
                  <li>
                    <code>ClaimClosed</code>: window leaves the term, or the
                    6-hour deadline passed.
                  </li>
                </ul>
              </article>
              <article className="rule-card">
                <span className="rule-tag mono">PAYOUT</span>
                <h3>Full cover, once</h3>
                <ul className="rule-list">
                  <li>
                    At least 8 of 10 readings must exist, or{" "}
                    <code>NotEnoughReadings</code>.
                  </li>
                  <li>
                    Every found reading must be below floor, or{" "}
                    <code>PriceHeld</code>.
                  </li>
                  <li>
                    A paid or released policy returns{" "}
                    <code>AlreadyPaid</code>.
                  </li>
                </ul>
              </article>
              <article className="rule-card">
                <span className="rule-tag mono">MONEY</span>
                <h3>Reserved stays reserved</h3>
                <ul className="rule-list">
                  <li>
                    The underwriter can withdraw free money only; asking for
                    more returns <code>PoolShort</code>.
                  </li>
                  <li>
                    After the claim deadline, anyone can call{" "}
                    <code>release</code>. Reserved cover returns to free money.
                  </li>
                  <li>
                    Claim is permissionless and always pays the policy owner.
                  </li>
                </ul>
              </article>
            </div>

            <div className="error-board">
              <div className="error-board-head">
                <span className="mono">ENUM ERROR</span>
                <span className="mono">CODE</span>
                <span className="mono">WHEN THE CONTRACT SAYS NO</span>
              </div>
              <div className="error-rows">
                {RULES_ERRORS.map(([code, name, when]) => (
                  <div className="error-row" key={name}>
                    <code>{name}</code>
                    <span className="mono error-code">#{code}</span>
                    <span>{when}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Real vs stand-in */}
        <section className="section real-section" id="real">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Labels, not hand-waving</p>
              <h2>What&apos;s real. What&apos;s a stand-in.</h2>
              <p className="section-lede">
                Every claim in this prototype is labelled. The full table lives
                in <code>REAL_VS_MOCKED.md</code> in the public repo.
              </p>
            </div>
            <div className="truth-layout">
              <div
                className="truth-table"
                role="table"
                aria-label="Real versus mocked"
              >
                <div className="truth-row truth-head" role="row">
                  <span role="columnheader">Label</span>
                  <span role="columnheader">Thing</span>
                  <span role="columnheader">What that means</span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell">
                    <LabelBadge label="REAL" />
                  </span>
                  <strong role="cell">Reflector prices</strong>
                  <span role="cell">
                    Live oracle prices on Stellar testnet, 14 decimals,
                    five-minute ticks. Read by the contract at claim time.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell">
                    <LabelBadge label="REAL" />
                  </span>
                  <strong role="cell">Contract rules &amp; payouts</strong>
                  <span role="cell">
                    Kleep on Stellar testnet. Immutable terms, no upgrades, no
                    admin setters. Payouts are real testnet token transfers.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell">
                    <LabelBadge label="STAND-IN" />
                  </span>
                  <strong role="cell">KUSD test dollar</strong>
                  <span role="cell">
                    A 7-decimal test token we mint and faucet. Used for every
                    pool, fee and payout. Play money, never real dollars.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell">
                    <LabelBadge label="STAND-IN" />
                  </span>
                  <strong role="cell">Underwriter &amp; keeper</strong>
                  <span role="cell">
                    A testnet account. Not a real insurer, market maker or
                    custodian. The keeper only calls public contract functions.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell">
                    <LabelBadge label="DEMO" />
                  </span>
                  <strong role="cell">XLM demo market</strong>
                  <span role="cell">
                    <strong>DEMO:</strong> <code>is_demo = true</code> immutable
                    flag sets floor above spot and skips the buy-time{" "}
                    <code>AlreadyBelowFloor</code> and real-market{" "}
                    <code>PriceShaky</code> checks only; stale-price, solvency,
                    and all 7 on-chain claim rules are identical to real
                    markets.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell">
                    <LabelBadge label="PLACEHOLDER" />
                  </span>
                  <strong role="cell">Fee rates</strong>
                  <span role="cell">
                    1% chosen to exercise the fee path, not a market-calibrated
                    premium.
                  </span>
                </div>
              </div>
              <aside className="truth-aside">
                <p className="truth-aside-kicker mono">NO MOCKS DEPLOYED</p>
                <h3>The deployed WASM is the tested WASM.</h3>
                <p>
                  The only stub oracle lives inside <code>#[cfg(test)]</code>{" "}
                  and is excluded from the release build. There are no replay
                  scripts and no fake oracle responses in the live contract.
                </p>
                <a
                  className="text-link"
                  href={`${REPO_URL}/blob/main/REAL_VS_MOCKED.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Read REAL_VS_MOCKED.md <span aria-hidden="true">→</span>
                </a>
              </aside>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="cta-band">
          <div className="container cta-inner">
            <div>
              <p className="eyebrow eyebrow-light">No wallet needed</p>
              <h2>See the contract pay — or refuse — in under two minutes.</h2>
              <p>
                Run a live payout on a ripe XLM demo policy, try to cheat a
                healthy USDC policy, then mint a throwaway testnet wallet if
                you want to go further.
              </p>
            </div>
            <div className="cta-actions">
              <div className="cta-buttons">
                <Link className="btn btn-primary btn-lg" href="/app">
                  Open the live demo <span aria-hidden="true">→</span>
                </Link>
                <a
                  className="btn btn-ghost-light btn-lg"
                  href={`${EXPLORER}/tx/${PAYOUT_TX}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  See a real payout tx
                </a>
              </div>
              <span className="cta-micro mono">
                21/21 tests · live testnet payouts · read{" "}
                <a
                  href={`${REPO_URL}/blob/main/EVIDENCE.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  EVIDENCE.md ↗
                </a>
              </span>
            </div>
          </div>
        </section>
      </main>

      <div className="mobile-cta" aria-label="Try Kleep">
        <span className="mobile-cta-copy">
          <strong>Free · no wallet</strong>
          <span>60-second payout check</span>
        </span>
        <Link className="btn btn-primary" href="/app#payout">
          Try it now <span aria-hidden="true">→</span>
        </Link>
      </div>

      <SiteFooter />
    </div>
  );
}
