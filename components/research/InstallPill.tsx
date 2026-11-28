"use client";

import { useState } from "react";

export function InstallPill() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText("npx create-egregore@latest").then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <button
      type="button"
      className="eg-install-pill"
      onClick={handleCopy}
      aria-label="Copy install command: npx create-egregore@latest"
    >
      <span>
        <span className="eg-install-pill-cmd">npx</span> create-egregore@latest
      </span>
      <span className="eg-install-pill-hint">{copied ? "copied" : "copy"}</span>
    </button>
  );
}
