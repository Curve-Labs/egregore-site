"use client";

import { useEffect, useState } from "react";

type Mode = "light" | "auto" | "dark";

declare global {
  interface Window {
    __egTheme?: {
      read: () => Mode;
      cycle: () => Mode;
    };
  }
}

const ICONS: Record<Mode, string> = {
  light: "☀",
  auto: "◐",
  dark: "☾",
};

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("auto");

  useEffect(() => {
    if (window.__egTheme) {
      setMode(window.__egTheme.read());
    }
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: Mode }>).detail;
      if (detail?.mode) setMode(detail.mode);
    };
    window.addEventListener("eg-theme-changed", onChange);
    return () => window.removeEventListener("eg-theme-changed", onChange);
  }, []);

  const handleCycle = () => {
    if (window.__egTheme) {
      setMode(window.__egTheme.cycle());
    }
  };

  return (
    <button
      type="button"
      className="eg-theme-btn"
      onClick={handleCycle}
      aria-label={`Theme mode: ${mode}. Click to switch.`}
    >
      <span aria-hidden="true">{ICONS[mode]}</span>
      <span className="eg-theme-label">{mode}</span>
    </button>
  );
}
