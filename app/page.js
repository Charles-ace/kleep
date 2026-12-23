import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import LiveMarkets from "@/components/LiveMarkets";
import LabelBadge from "@/components/LabelBadge";
import { REPO_URL } from "@/lib/config.js";

export const metadata = {
  title: "Kleep — Sleep through the depeg",
  description:
    "Parametric downside cover for stablecoins on Stellar testnet. If Reflector prints below your floor for 8 of 10 five-minute ticks, the contract pays.",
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
                Stellar testnet · no real money
              </p>
              <h1>
                Sleep through
                <br />
                the <span className="hl">depeg.</span>
              </h1>
              <p className="hero-lede">
                Kleep is parametric downside cover for stablecoins. Pick a
                floor. If Reflector prints below it for 8 of 10 five-minute
                ticks, the contract pays the full cover. If the floor holds,
                the premium is gone.
              </p>
              <div className="hero-ctas">
                <Link className="btn btn-primary btn-lg" href="/app">
                  Open the demo <span aria-hidden="true">→</span>
                </Link>
                <a className="btn btn-outline btn-lg" href="#rules">
                  Read the rules
                </a>
              </div>
              <ul className="hero-points" aria-label="Demo facts">
                <li>No sign-up</li>
                <li>No funded wallet</li>
                <li>Under 2 minutes</li>
              </ul>
            </div>

            <div className="hero-art">
              <div className="specimen-wrap">
                <div className="specimen-back" aria-hidden="true" />
                <article className="policy-ticket specimen">
                  <header className="ticket-top">
                    <span className="ticket-kicker">POLICY SPECIMEN</span>
                    <LabelBadge label="REAL" />
                  </header>
                  <div className="ticket-asset">
                    <span className="ticket-symbol">USDC</span>
                    <span className="ticket-state">downside cover</span>
                  </div>
                  <div className="ticket-floor">
                    <span className="tiny-label">Floor locked at</span>
                    <span className="ticket-big mono">$0.98</span>
                  </div>
                  <div className="ticket-perf" aria-hidden="true" />
                  <dl className="ticket-rows">
                    <div>
                      <dt>Cover</dt>
                      <dd>
                        1,000 KUSD <LabelBadge label="STAND-IN" />
                      </dd>
                    </div>
                    <div>
                      <dt>Premium</dt>
                      <dd>
                        1% <LabelBadge label="PLACEHOLDER" />
                      </dd>
                    </div>
                    <div>
                      <dt>Waiting</dt>
                      <dd>1 hour</dd>
                    </div>
                    <div>
                      <dt>Term</dt>
                      <dd>7 days</dd>
                    </div>
                    <div>
                      <dt>Trigger</dt>
                      <dd>8 of 10 ticks below floor</dd>
                    </div>
                    <div>
                      <dt>Claim window</dt>
                      <dd>6 hours after term end</dd>
                    </div>
                  </dl>
                  <footer className="ticket-foot">
                    <span className="ticket-stamp">TESTNET · DEMO MONEY</span>
                    <span className="ticket-no">NO. 0001</span>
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
            </div>
          </div>
        </section>

        {/* Key numbers */}
        <section className="stat-band" aria-label="Kleep in three numbers">
          <div className="container stat-grid">
            <div className="stat">
              <span className="stat-num mono">10</span>
              <span className="stat-unit">ticks</span>
              <p>
                Five-minute Reflector prints make one 50-minute claim window.
              </p>
            </div>
            <div className="stat">
              <span className="stat-num mono">8/10</span>
              <span className="stat-unit">needed</span>
              <p>
                Found readings must all be below floor. Missing ticks are not
                breaches.
              </p>
            </div>
            <div className="stat">
              <span className="stat-num mono">6h</span>
              <span className="stat-unit">to claim</span>
              <p>
                After the term ends, claim or lose it. Unclaimed cover returns
                to the pool.
              </p>
            </div>
          </div>
        </section>

        {/* Live strip */}
        <section className="section live-section" id="live">
          <div className="container">
            <LiveMarkets />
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
                <h3>Buy cover above a floor.</h3>
                <p>
                  The market fixes asset, floor, fee, waiting time and term at
                  creation. A real market refuses a buy if spot is already
                  below floor, if the newest price is stale, or if the pool
                  cannot reserve the cover.
                </p>
                <p className="step-aside">
                  The XLM demo market uses a high floor and skips only the
                  buy-time below-floor check, so there is always something ripe
                  to show.
                </p>
              </article>
              <article className="step-card">
                <span className="step-num mono">02</span>
                <h3>Reflector prints ten ticks.</h3>
                <p>
                  A claim window is ten aligned five-minute ticks. It must start
                  at or after the policy&apos;s first eligible tick, finish
                  inside the term, and have at least 8 of 10 readings present.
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
                  Every found reading must be below the floor. Then the contract
                  moves the full cover from reserved pool money to the policy
                  owner, once. Claim within six hours of the term ending.
                </p>
                <p className="step-aside">
                  One reading at or above the floor blocks the whole window. A
                  second claim is rejected.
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
                reserved money. Ten named errors, all tested. A claim depends on
                about 21 hours of Reflector price history — up to 1 hour of
                waiting, a 7-day term, and a 6-hour claim window. A payout not
                claimed in time is lost; its reserved cover returns to the pool.
              </p>
            </div>

            <div className="rules-grid">
              <article className="rule-card">
                <span className="rule-tag mono">BUY</span>
                <h3>Three gates</h3>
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
                    <code>eligible_from</code>.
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
              <div className="truth-table" role="table" aria-label="Real versus mocked">
                <div className="truth-row truth-head" role="row">
                  <span role="columnheader">Label</span>
                  <span role="columnheader">Thing</span>
                  <span role="columnheader">What that means</span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell"><LabelBadge label="REAL" /></span>
                  <strong role="cell">Reflector prices</strong>
                  <span role="cell">
                    Live oracle prices on Stellar testnet, 14 decimals,
                    five-minute ticks. Read by the contract at claim time.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell"><LabelBadge label="REAL" /></span>
                  <strong role="cell">Contract rules &amp; payouts</strong>
                  <span role="cell">
                    Kleep on Stellar testnet. Immutable terms, no upgrades,
                    no admin setters. Payouts are real testnet token transfers.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell"><LabelBadge label="STAND-IN" /></span>
                  <strong role="cell">KUSD test dollar</strong>
                  <span role="cell">
                    A 7-decimal test token we mint and faucet. Used for every
                    pool, fee and payout. Play money, never real dollars.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell"><LabelBadge label="STAND-IN" /></span>
                  <strong role="cell">Underwriter &amp; keeper</strong>
                  <span role="cell">
                    A testnet account. Not a real insurer, market maker or
                    custodian. The keeper only calls public contract functions.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell"><LabelBadge label="DEMO" /></span>
                  <strong role="cell">XLM demo market</strong>
                  <span role="cell">
                    <strong>DEMO:</strong> <code>is_demo = true</code>{" "}
                    immutable flag sets floor above spot and skips buy-time{" "}
                    <code>AlreadyBelowFloor</code> only; stale-price, solvency,
                    and all 7 on-chain claim rules are identical to real
                    markets.
                  </span>
                </div>
                <div className="truth-row" role="row">
                  <span role="cell"><LabelBadge label="PLACEHOLDER" /></span>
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
              <p className="eyebrow eyebrow-light">Try it on testnet</p>
              <h2>Two minutes. One real testnet payout.</h2>
              <p>
                Run a ripe XLM demo payout, try to cheat a healthy USDC policy,
                and mint a throwaway wallet with test dollars.
              </p>
            </div>
            <div className="cta-actions">
              <Link className="btn btn-primary btn-lg" href="/app">
                Open the live demo <span aria-hidden="true">→</span>
              </Link>
              <a
                className="btn btn-ghost-light btn-lg"
                href={`${REPO_URL}/blob/main/EVIDENCE.md`}
                target="_blank"
                rel="noreferrer"
              >
                Read the evidence
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
