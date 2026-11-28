import Link from "next/link";
import { ThemeToggle } from "@/components/sovereign/ThemeToggle";

export function SiteHeader({ active }: { active?: "home" | "pricing" }) {
  return (
    <header className="mkt-header">
      <div className="mkt-header-inner">
        <Link href="/" className="mkt-brand" aria-label="Egregore home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_egregore.svg" alt="Egregore" className="mkt-logo-light" height={26} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_egregore_light.svg" alt="Egregore" className="mkt-logo-dark" height={26} />
        </Link>

        <nav className="mkt-nav" aria-label="Primary">
          <Link href="/research">research</Link>
          <Link href="/docs">docs</Link>
          <Link href="/pricing" className={active === "pricing" ? "is-active" : undefined}>
            pricing
          </Link>
          <a
            href="https://github.com/egregore-labs/egregore"
            target="_blank"
            rel="noopener noreferrer"
            className="mkt-nav-hide-sm"
          >
            github
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
