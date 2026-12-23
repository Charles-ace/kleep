import Link from "next/link";
import Logo from "./Logo";

export default function SiteHeader({ app = false }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo href="/" />
        <nav className="site-nav" aria-label="Primary">
          {app ? (
            <>
              <Link href="/">Home</Link>
              <Link href="/#how">How it works</Link>
              <Link href="/#rules">Rules</Link>
              <Link href="/#real">Real vs stand-in</Link>
            </>
          ) : (
            <>
              <a href="#live">Live floors</a>
              <a href="#try">60-second proof</a>
              <a href="#how">How it works</a>
              <a href="#rules">Rules</a>
              <a href="#real">Real vs stand-in</a>
            </>
          )}
        </nav>
        {app ? (
          <a className="btn btn-sm btn-outline header-cta" href="#wallet">
            Get demo wallet
          </a>
        ) : (
          <Link className="btn btn-sm btn-primary header-cta" href="/app">
            Open live demo <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </header>
  );
}
