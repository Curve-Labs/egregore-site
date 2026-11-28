"use client";

import { useState } from "react";

export function CopyCommandPill() {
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
      className={`mkt-install-pill${copied ? " is-copied" : ""}`}
      onClick={handleCopy}
      aria-label="Copy install command: npx create-egregore@latest"
    >
      <span>
        <span className="mkt-install-npx">npx</span> create-egregore@latest
      </span>
      <span className="mkt-install-status">{copied ? "copied" : "copy"}</span>
    </button>
  );
}
