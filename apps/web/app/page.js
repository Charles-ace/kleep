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

const TRUTH_LABELS = [
  ["REAL", "Reflector prices"],
  ["REAL", "Contract & testnet payouts"],
  ["STAND-IN", "KUSD test dollar"],
  ["STAND-IN", "Keeper & underwriter"],
  ["DEMO", "XLM demo market"],
  ["PLACEHOLDER", "Fee rates"],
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
                <strong>Downside cover for stablecoins.</strong> If Reflector
                prints below your floor for 8 of 10 five-minute ticks, the
                contract pays the full cover. If the floor holds, the premium is
                gone.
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
                No sign-up · no wallet needed · under 2 minutes
              </p>
              <p className="hero-facts mono">
                <strong>21/21</strong> tests pass · <strong>0</strong> mock
                prices · live testnet payout
              </p>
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
                      LIVE TESTNET PAYOUT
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
                          <span className="receipt-unit">
                            KUSD <LabelBadge label="STAND-IN" />
                          </span>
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
              </div>
            </div>
          </div>
        </section>

        {/* Live strip */}
        <section className="section live-section" id="live">
          <div className="container">
            <LiveMarkets />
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
                No wallet, no fee. Both call the live contract as free
                simulations on real Reflector prices.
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
                <h3>Try the payout</h3>
                <p>
                  Ten live XLM ticks, every one below the $0.50 demo floor. Ask
                  the contract what a claim returns.
                </p>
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
                <h3>Try to cheat</h3>
                <p>
                  A real USDC policy that held above its $0.98 floor. Ask the
                  contract to pay anyway and watch it refuse.
                </p>
                <Link className="btn btn-cheat btn-lg try-btn" href="/app#cheat">
                  Try to cheat <span aria-hidden="true">→</span>
                </Link>
              </article>
            </div>

            <p className="try-after">
              Want to buy cover yourself?{" "}
              <Link className="text-link" href="/app#wallet">
                Get the one-click demo wallet <span aria-hidden="true">→</span>
              </Link>
            </p>
          </div>
        </section>

        {/* Rules in short + truth labels */}
        <section className="section rules-section" id="rules">
          <div className="container">
            <div className="section-head section-head-light">
              <p className="eyebrow eyebrow-light">The short version</p>
              <h2>The rules are the product.</h2>
              <p className="section-lede">
                No upgrades. No admin setter for the oracle. No way to move
                reserved money. Eleven named errors, 21/21 tests passing.
              </p>
            </div>

            <div className="brief-grid">
              <ul className="brief-list">
                <li>
                  <strong>8 of 10 ticks below floor</strong> pays the full
                  cover, once. One tick at or above floor blocks the window
                  with <code>PriceHeld</code>.
                </li>
                <li>
                  <strong>At least 8 readings must exist.</strong> Missing ticks
                  never count as breaches.
                </li>
                <li>
                  <strong>Claim within 6 hours of term end.</strong> After that
                  the payout is lost and its cover returns to the pool.
                </li>
                <li>
                  <strong>Real markets wait 24 hours</strong> after buying and
                  reject a buy if any of the last 10 ticks is below $0.995. The
                  XLM demo waits one tick.
                </li>
              </ul>

              <aside className="rules-note">
                <span className="mono">BEFORE YOU BUY</span>
                <p>
                  Claims depend on roughly 21 hours of Reflector price history,
                  and a payout not claimed before the 6-hour deadline is lost.
                  Real USDT/USDC markets use the same ten-tick rule over a
                  7-day term after the 24-hour wait.
                </p>
                <div className="rules-links">
                  <a
                    className="text-link"
                    href={`${REPO_URL}#readme`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Full rulebook <span aria-hidden="true">↗</span>
                  </a>
                  <a
                    className="text-link"
                    href={`${REPO_URL}/blob/main/docs/EVIDENCE.md`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Evidence <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </aside>
            </div>

            <div className="truth-strip" id="real">
              <div className="truth-strip-head">
                <p className="eyebrow eyebrow-light">Truth labels</p>
                <a
                  className="truth-link mono"
                  href={`${REPO_URL}/blob/main/docs/REAL_VS_MOCKED.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Full disclosure ↗
                </a>
              </div>
              <ul className="truth-line">
                {TRUTH_LABELS.map(([label, thing]) => (
                  <li key={thing}>
                    <LabelBadge label={label} /> {thing}
                  </li>
                ))}
              </ul>
              <p className="truth-demo">
                <strong>DEMO:</strong> <code>is_demo = true</code> immutable
                flag sets floor above spot and skips the buy-time{" "}
                <code>AlreadyBelowFloor</code> and real-market{" "}
                <code>PriceShaky</code> checks only; stale-price, solvency, and
                all 7 on-chain claim rules are identical to real markets.
              </p>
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
