import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import LiveMarkets from "@/components/LiveMarkets";
import LabelBadge from "@/components/LabelBadge";
import { REPO_URL } from "@/lib/config.js";

const EXPLORER = "https://stellar.expert/explorer/testnet";
const PAYOUT_TX =
  "762ca176f072f076a3545baa4a5bed5285b0caec9a5dabe2f8788e36c364f992";

export const metadata = {
  title: "Kleep — payout cover for digital dollars",
  description:
    "A live demo of payout cover for digital dollars (stablecoins) on Stellar testnet. If a digital dollar like USDC stays below its floor for a 45-minute window, the contract pays the policy owner the full cover. Play money only.",
};

const TRUTH_LABELS = [
  ["REAL", "Reflector prices"],
  ["REAL", "Contract & testnet payouts"],
  ["STAND-IN", "KUSD play-money dollar"],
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
                Stellar testnet demo · play money only
              </p>
              <h1>
                Get paid if a digital dollar{" "}
                <span className="hl">breaks</span> its floor.
              </h1>
              <p className="hero-lede">
                <strong>
                  Kleep is payout cover for digital dollars.
                </strong>{" "}
                A digital dollar (also called a stablecoin, like USDC) is meant
                to stay worth $1. Each market sets a floor price: $0.98 for
                USDC and USDT. Pay a small fee; if every five-minute price
                reading in a 45-minute window is below that floor (at least 8
                readings must exist), the contract pays the policy owner the
                full cover. If the floor holds, the fee is gone. No real money
                — this is a live testnet demo you can try without a wallet.
              </p>
              <div className="hero-ctas">
                <Link className="btn btn-primary btn-lg" href="/app#payout">
                  Try the payout <span aria-hidden="true">→</span>
                </Link>
                <a className="btn btn-outline btn-lg" href="#live">
                  See live prices &amp; floors
                </a>
              </div>
              <p className="hero-cta-note">
                No sign-up · no crypto wallet needed · the demo hands your
                browser a throwaway testnet key
              </p>
              <p className="hero-facts mono">
                <strong>21/21</strong> contract tests pass · <strong>0</strong>{" "}
                mock prices · a real testnet payout is already confirmed
              </p>
            </div>

            <div className="hero-art">
              <div className="specimen-wrap">
                <div className="specimen-back" aria-hidden="true" />
                <article
                  className="policy-ticket specimen payout-receipt"
                  aria-label="Real testnet payout receipt: XLM demo policy 14 paid 1,000 test dollars to its owner"
                >
                  <header className="ticket-top">
                    <span className="ticket-kicker">
                      REAL TESTNET PAYOUT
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
                          demo policy #14 · 10 of 10 readings below floor
                        </span>
                      </div>
                      <div className="ticket-floor">
                        <span className="tiny-label">
                          Paid to the policy owner
                        </span>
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
                      <dt>Highest reading</dt>
                      <dd>$0.11695 · below floor</dd>
                    </div>
                  </dl>
                  <footer className="ticket-foot receipt-foot">
                    <a
                      className="receipt-link"
                      href={`${EXPLORER}/tx/${PAYOUT_TX}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      TX 762ca176…64f992 · view ↗
                    </a>
                    <span className="ticket-no">POLICY #14</span>
                  </footer>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* Plain-English explainer */}
        <section className="plain-section" aria-labelledby="plain-title">
          <div className="container">
            <div className="plain-card">
              <div className="plain-head">
                <p className="eyebrow">New here? Start with this</p>
                <h2 id="plain-title">What Kleep is, in plain English.</h2>
                <p className="plain-lede">
                  Kleep is a working demo of payout cover for digital dollars.
                  It runs on Stellar&apos;s test network with play money, so
                  you can try the whole thing without risk and without a
                  crypto wallet.
                </p>
              </div>
              <ol className="plain-steps">
                <li>
                  <span className="plain-no mono">01</span>
                  <h3>A digital dollar should stay worth $1</h3>
                  <p>
                    Digital dollars — also called stablecoins, like USDC and
                    USDT — are digital tokens meant to always be worth $1.
                    Sometimes their price slips below $1.
                  </p>
                </li>
                <li>
                  <span className="plain-no mono">02</span>
                  <h3>Each market sets a floor price</h3>
                  <p>
                    The floor is the line that triggers a payout: $0.98 for
                    USDC and USDT, and $0.50 for the XLM demo market. You pay
                    a small fee upfront for cover: in the test wallet, 10 KUSD
                    of play money buys 1,000 KUSD of cover.
                  </p>
                </li>
                <li>
                  <span className="plain-no mono">03</span>
                  <h3>Ten readings decide the payout</h3>
                  <p>
                    Reflector, Stellar&apos;s price service, records a price
                    every five minutes. If at least 8 of the 10 readings in a
                    45-minute window exist and every one is below the floor,
                    the contract pays the policy owner the full cover. One
                    reading at or above the floor blocks that window.
                  </p>
                </li>
              </ol>
              <p className="plain-foot">
                <LabelBadge label="STAND-IN" /> KUSD is the play-money dollar
                used here; it has no cash value.{" "}
                <LabelBadge label="REAL" /> The prices and payouts are real
                transactions on Stellar testnet — they just move play money.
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

        {/* Two tests */}
        <section className="section try-section" id="try">
          <div className="container">
            <div className="section-head section-head-row">
              <div>
                <p className="eyebrow">Two 60-second tests</p>
                <h2>See the contract pay — and say no.</h2>
              </div>
              <p className="section-lede">
                No sign-up and no crypto wallet. The payout test gives your
                browser a throwaway testnet key for a demo policy that is
                ready to pay, so you can send the claim yourself and watch the
                balance rise. The cheat test is a free what-if on a real USDC
                policy that stayed above its floor.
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
                  A demo XLM policy that is ready to pay: ten live price
                  readings, all below its $0.50 floor. Take its throwaway
                  testnet key, send the claim yourself, and watch that
                  account&apos;s play-money balance rise from 990 to 1,990
                  KUSD.
                </p>
                <Link className="btn btn-primary btn-lg try-btn" href="/app#payout">
                  Try the payout <span aria-hidden="true">→</span>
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
                  A real USDC policy whose price stayed at or above its $0.98
                  floor. Ask the contract to pay anyway — it refuses with
                  error #6, <code>PriceHeld</code>, and nothing moves.
                </p>
                <Link className="btn btn-cheat btn-lg try-btn" href="/app#cheat">
                  Try to cheat <span aria-hidden="true">→</span>
                </Link>
              </article>
            </div>

            <p className="try-after">
              Want to buy cover yourself?{" "}
              <Link className="text-link" href="/app#wallet">
                Get the one-click test wallet <span aria-hidden="true">→</span>
              </Link>
            </p>
          </div>
        </section>

        {/* Rules in short + truth labels */}
        <section className="section rules-section" id="rules">
          <div className="container">
            <div className="section-head section-head-light">
              <p className="eyebrow eyebrow-light">The short version</p>
              <h2>The payout rules, in plain English.</h2>
              <p className="section-lede">
                No upgrades. No back door to the price feed. No admin way to
                touch money reserved for payouts. Eleven named errors, 21/21
                contract tests passing.
              </p>
            </div>

            <div className="brief-grid">
              <ul className="brief-list">
                <li>
                  <strong>Every recorded reading must be below the floor.</strong>{" "}
                  A payout window is ten readings, five minutes apart (45
                  minutes). At least 8 must exist, and if any reading is at or
                  above the floor the window is blocked with{" "}
                  <code>PriceHeld</code>. A claim pays the full cover once.
                </li>
                <li>
                  <strong>Missing readings never count against a payout.</strong>{" "}
                  They simply do not count toward the eight required.
                </li>
                <li>
                  <strong>Claim within 6 hours of the policy ending.</strong>{" "}
                  After that the payout is lost and its reserved cover returns
                  to the pool.
                </li>
                <li>
                  <strong>Real markets wait 24 hours after buying</strong> and
                  reject a purchase if any of the last ten readings is below
                  $0.995. The XLM demo waits for the next reading. Real
                  USDT/USDC cover runs 8 days: a 24-hour wait plus 7 protected
                  days.
                </li>
              </ul>

              <aside className="rules-note">
                <span className="mono">BEFORE YOU BUY</span>
                <p>
                  Claims rely on roughly 21 hours of Reflector price history,
                  and a payout not claimed before the 6-hour deadline is lost.
                  Real USDT/USDC markets use the same ten-reading rule over an
                  8-day term (24-hour wait + 7 protected days). A crash that is
                  predicted more than a day ahead can still be bought into:
                  the 24-hour wait only delays when a policy can be claimed,
                  not whether you can buy cover today.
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
              <p className="truth-plain">
                In short: the prices and payouts are real Stellar testnet
                activity, but everything uses play money. KUSD is a test
                dollar, the keeper and underwriter are our testnet accounts,
                the XLM market is a deliberately rigged demo for showing a
                payout, and fee rates are placeholders.
              </p>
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
          <strong>No sign-up or wallet needed</strong>
          <span>See a real testnet payout</span>
        </span>
        <Link className="btn btn-primary" href="/app#payout">
          Try the payout <span aria-hidden="true">→</span>
        </Link>
      </div>

      <SiteFooter />
    </div>
  );
}
