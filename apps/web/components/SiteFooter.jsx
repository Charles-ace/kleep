import Link from "next/link";
import { KLEEP_ID, REPO_URL } from "@/lib/config.js";
import LabelBadge from "./LabelBadge";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <p className="footer-word">kleep</p>
            <p className="footer-tag">
              Payout cover for digital dollars, live on Stellar testnet. Play
              money only.
            </p>
          </div>
          <div className="footer-col">
            <h3>Explore</h3>
            <Link href="/app">Live demo</Link>
            <Link href="/#live">Live prices</Link>
            <Link href="/#try">Two tests</Link>
            <Link href="/#rules">The rules</Link>
            <Link href="/#real">What&apos;s real</Link>
          </div>
          <div className="footer-col">
            <h3>Proof</h3>
            <a href={`${REPO_URL}/blob/main/docs/EVIDENCE.md`} target="_blank" rel="noreferrer">
              Evidence
            </a>
            <a href={`${REPO_URL}/blob/main/docs/REAL_VS_MOCKED.md`} target="_blank" rel="noreferrer">
              Real vs play money
            </a>
            <a href={`${REPO_URL}#readme`} target="_blank" rel="noreferrer">
              README
            </a>
            <a
              href={`https://stellar.expert/explorer/testnet/contract/${KLEEP_ID}`}
              target="_blank"
              rel="noreferrer"
            >
              Contract on Explorer
            </a>
          </div>
          <div className="footer-col footer-truth">
            <h3>Truth labels</h3>
            <div className="badge-row">
              <LabelBadge label="REAL" title="Reflector price readings and on-chain testnet contract payouts" />
              <LabelBadge label="DEMO" title="XLM demo market" />
              <LabelBadge label="STAND-IN" title="Play-money KUSD and testnet keeper/underwriter" />
              <LabelBadge label="PLACEHOLDER" title="Fee rates" />
            </div>
            <p>
              Prices are REAL Reflector readings on Stellar testnet. KUSD is
              play money. No real funds, no real coverage.
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            Kleep is a hackathon prototype on Stellar testnet. Not audited, not
            financial advice, and not a promise of real-world payout.
          </p>
          <p className="mono footer-contract" title={KLEEP_ID}>
            Kleep · {KLEEP_ID.slice(0, 6)}…{KLEEP_ID.slice(-6)}
          </p>
        </div>
      </div>
    </footer>
  );
}
