import Link from "next/link";

export default function Logo({ href = "/" }) {
  return (
    <Link href={href} className="logo" aria-label="Kleep home">
      <svg
        className="logo-mark"
        width="30"
        height="30"
        viewBox="0 0 30 30"
        aria-hidden="true"
      >
        <rect className="logo-box" x="0" y="0" width="30" height="30" rx="9" />
        <line className="logo-floor" x1="6" y1="20" x2="24" y2="20" />
        <circle className="logo-spot" cx="19" cy="12.5" r="3.6" />
      </svg>
      <span className="logo-word">kleep</span>
    </Link>
  );
}
