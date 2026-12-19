import Link from "next/link";

export function BondMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path d="m14 24 12-8" stroke="currentColor" strokeWidth="2" />
      <circle cx="10" cy="27" r="7" stroke="currentColor" strokeWidth="2" />
      <circle cx="30" cy="13" r="7" fill="currentColor" />
    </svg>
  );
}

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className={`bond-brand ${light ? "brand-light" : ""}`}
      aria-label="VieHackathon home"
    >
      <BondMark />
      <span>VieHackathon</span>
    </Link>
  );
}
