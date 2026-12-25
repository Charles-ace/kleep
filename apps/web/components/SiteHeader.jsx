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
              <Link href="/#live">Live prices</Link>
              <Link href="/#rules">The rules</Link>
              <Link href="/#real">What&apos;s real</Link>
            </>
          ) : (
            <>
              <a href="#live">Live prices</a>
              <a href="#try">Try it</a>
              <a href="#rules">The rules</a>
              <a href="#real">What&apos;s real</a>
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
