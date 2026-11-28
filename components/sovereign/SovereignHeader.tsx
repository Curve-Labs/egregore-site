"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

interface SovereignHeaderProps {
  active?: "home" | "research";
  narrow?: boolean;
  showProgress?: boolean;
}

export function SovereignHeader({
  active,
  narrow = false,
  showProgress = false,
}: SovereignHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 10);

      if (showProgress && progressRef.current) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.max(0, Math.min(1, y / docH)) : 0;
        progressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [showProgress]);

  return (
    <header className={`sg-header${scrolled ? " is-scrolled" : ""}${narrow ? " is-narrow" : ""}`}>
      <div className="sg-header-inner">
        <Link href="/" className="sg-brand" aria-label="Egregore home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_egregore.svg" alt="Egregore" className="sg-logo-light" height={25} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_egregore_light.svg" alt="Egregore" className="sg-logo-dark" height={25} />
        </Link>

        <nav className="sg-nav" aria-label="Primary">
          <Link
            href="/research"
            className={`sg-nav-link${active === "research" ? " is-active" : ""}`}
          >
            research
          </Link>
          <Link href="/docs" className="sg-nav-link">
            docs
          </Link>
          <a
            href="https://github.com/egregore-labs/egregore"
            target="_blank"
            rel="noopener noreferrer"
            className="sg-nav-link sg-nav-hide-sm"
          >
            github
          </a>
          <span className="sg-nav-sep" aria-hidden="true" />
          <ThemeToggle />
        </nav>
      </div>

      {showProgress && (
        <div className="sg-progress-track" aria-hidden="true">
          <div ref={progressRef} className="sg-progress-bar" />
        </div>
      )}
    </header>
  );
}
