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
  const [hidden, setHidden] = useState(false);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const lastYRef = useRef(0);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = Math.max(0, window.scrollY);
      const prevY = lastYRef.current;
      const delta = y - prevY;

      setScrolled(y > 12);

      if (y <= 64) {
        setHidden(false);
      } else if (delta > 8) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }

      lastYRef.current = y;

      if (showProgress && progressRef.current) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.max(0, Math.min(1, y / docH)) : 0;
        progressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    lastYRef.current = Math.max(0, window.scrollY);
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
    <>
      {showProgress && (
        <div className="sg-progress-fixed" aria-hidden="true">
          <div ref={progressRef} className="sg-progress-bar" />
        </div>
      )}

      <header
        className={`sg-header${scrolled ? " is-scrolled" : ""}${hidden ? " is-hidden" : ""}${narrow ? " is-narrow" : ""}`}
      >
        <div className="sg-header-inner">
          <Link href="/" className="sg-brand" aria-label="Egregore home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_egregore.svg" alt="Egregore" className="sg-logo-light" height={24} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_egregore_light.svg" alt="Egregore" className="sg-logo-dark" height={24} />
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
      </header>

      <div className="sg-header-spacer" aria-hidden="true" />
    </>
  );
}
