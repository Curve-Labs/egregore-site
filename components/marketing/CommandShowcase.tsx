"use client";

import { useEffect, useState } from "react";

interface CommandSpec {
  id: string;
  cmd: string;
  args?: string;
  title: string;
  desc: string;
  branch: string;
  blocks: Array<() => React.ReactNode>;
}

const COMMANDS: CommandSpec[] = [
  {
    id: "invite",
    cmd: "/invite",
    args: "mia@studio.dev",
    title: "Make it multiplayer",
    desc: "One command brings a teammate into shared memory and coordination workflows from session one.",
    branch: "develop",
    blocks: [
      () => <span className="mkt-term-dim">  Inviting mia@studio.dev...</span>,
      () => (
        <>
          {"  "}
          <span className="mkt-term-accent">&#10003;</span> GitHub org invitation sent{"\n  "}
          <span className="mkt-term-accent">&#10003;</span> Memory access granted{"\n  "}
          <span className="mkt-term-accent">&#10003;</span> Shared relationships linked
        </>
      ),
      () => (
        <span className="mkt-term-dim">
          {"  Mia inherits your organization's accumulated context from her first session.\n  "}
          <span className="mkt-term-accent">&rarr;</span> handoff something to get her started
        </span>
      ),
    ],
  },
  {
    id: "handoff",
    cmd: "/handoff",
    title: "Atomic unit of AI-native coordination",
    desc: "Carries not just the state of work, but the decisions, trade-offs, and reasoning that produced it.",
    branch: "dev/alex/dashboard-redesign",
    blocks: [
      () => <span className="mkt-term-accent">&#9998; Handoff saved</span>,
      () => (
        <>
          <span className="mkt-term-dim">  What I did:</span>
          {"\n  Redesigned the dashboard layout, rewired data layer\n  Added responsive breakpoints for mobile"}
        </>
      ),
      () => (
        <>
          <span className="mkt-term-dim">  Still open:</span>
          {"\n  "}
          <span className="mkt-term-accent">&rarr;</span> loading state flickers on slow connections
          {"\n  "}
          <span className="mkt-term-accent">&rarr;</span> accessibility audit on new color tokens
        </>
      ),
      () => (
        <>
          <span className="mkt-term-accent">&#10003;</span>{" "}
          <span className="mkt-term-dim">
            pushed to memory &middot; Alex&apos;s next session will restore this context
          </span>
        </>
      ),
    ],
  },
  {
    id: "save",
    cmd: "/save",
    title: "Automate the git workflow",
    desc: "Stage, commit with provenance, push, and open a pull request in a single command.",
    branch: "dev/alex/dashboard-redesign",
    blocks: [
      () => (
        <>
          Saving to <span className="mkt-term-accent">dev/alex/dashboard-redesign</span>
        </>
      ),
      () => (
        <span className="mkt-term-dim">
          {"  \u2713 4 files staged\n  \u2713 committed: \"redesign dashboard layout + mobile breakpoints\"\n  \u2713 pushed to origin"}
        </span>
      ),
      () => (
        <>
          <span className="mkt-term-accent">&#10003;</span> PR #87 created{"\n"}
          <span className="mkt-term-dim">
            {"  github.com/studio/app/pull/87\n  "}
            <span className="mkt-term-accent">&rarr;</span> Mia added as reviewer
          </span>
        </>
      ),
    ],
  },
  {
    id: "activity",
    cmd: "/activity",
    title: "See the whole board",
    desc: "What happened today, open threads, pending handoffs, and active momentum — worth a thousand standups.",
    branch: "develop",
    blocks: [
      () => (
        <>
          <span className="mkt-term-soft">STUDIO EGREGORE &middot; ACTIVITY</span>{" "}
          <span className="mkt-term-dim">alex &middot; today</span>
          {"\n"}
          <span className="mkt-term-dim">──────────────────────────────────────────────────────</span>
          {"\n3 sessions today. Mia shipped the new color system.\nJordan's migration is ready for review."}
        </>
      ),
      () => (
        <>
          <span className="mkt-term-dim">HANDOFFS</span>
          {"\n  "}
          <span className="mkt-term-accent">&bull;</span> Mia &rarr; you: color token review{" "}
          <span className="mkt-term-dim">(2h ago)</span>
        </>
      ),
      () => (
        <>
          <span className="mkt-term-dim">SESSIONS</span>
          {"\n  Today     Alex: dashboard redesign\n  Today     Mia: color system + design tokens\n  Today     Jordan: v2 schema migration"}
        </>
      ),
      () => (
        <>
          <span className="mkt-term-dim">QUESTS (2 active)</span>
          {"\n  onboarding-flow    12 artifacts &middot; 3d ago\n  perf-audit          4 artifacts &middot; 1d ago"}
        </>
      ),
    ],
  },
  {
    id: "deep-reflect",
    cmd: "/deep-reflect",
    args: "on the architecture disagreement",
    title: "Surface what\u2019s beneath",
    desc: "Traverses accumulated decisions, handoffs, and quests to reveal the patterns forming between them.",
    branch: "develop",
    blocks: [
      () => <span className="mkt-term-dim">  Reading 43 artifacts across 3 quests...</span>,
      () => (
        <>
          <span className="mkt-term-soft">  &#9679; Selecting relevant evidence...</span>
          {"\n"}
          <span className="mkt-term-dim">
            {"    9 artifacts selected \u00B7 5 weeks \u00B7 27 linked threads\n    3/3 consensus on core finding."}
          </span>
        </>
      ),
      () => (
        <>
          {"  You're not having a technical disagreement.\n  You're having a disagreement about "}
          <span className="mkt-term-accent">time</span>.{"\n\n"}
          <span className="mkt-term-dim">
            {"  Both sides cite the same handoff and the bitter lesson as\n  justification for opposite architectures. They agree on the\n  principle. They disagree on when \"the long run\" starts."}
          </span>
        </>
      ),
      () => (
        <>
          {"  "}
          <span className="mkt-term-note">&#9670; gap</span>{" "}
          <span className="mkt-term-soft">&middot; unnamed variable</span>
          {"\n"}
          <span className="mkt-term-dim">
            {"    No artifact marks when \"the long run\" transitions to \"now.\""}
          </span>
        </>
      ),
    ],
  },
];

export function CommandShowcase() {
  const [activeId, setActiveId] = useState(COMMANDS[0].id);
  const [runKey, setRunKey] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [shownBlocks, setShownBlocks] = useState(0);

  const current = COMMANDS.find((c) => c.id === activeId) ?? COMMANDS[0];
  const fullCmd = current.args ? `${current.cmd} ${current.args}` : current.cmd;

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setTypedLen(fullCmd.length);
      setShownBlocks(current.blocks.length);
      return;
    }

    setTypedLen(0);
    setShownBlocks(0);

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    let cancelled = false;

    const charDelay = 24;
    for (let i = 1; i <= fullCmd.length; i++) {
      timers.push(
        setTimeout(() => {
          if (!cancelled) setTypedLen(i);
        }, 70 + i * charDelay),
      );
    }

    const cmdDoneAt = 70 + fullCmd.length * charDelay + 170;
    current.blocks.forEach((_, idx) => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) setShownBlocks(idx + 1);
        }, cmdDoneAt + idx * 185),
      );
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [activeId, runKey, fullCmd, current.blocks]);

  const handleSelect = (id: string) => {
    setActiveId(id);
    setRunKey((k) => k + 1);
  };

  const typedText = fullCmd.slice(0, typedLen);
  const cmdPart = typedText.slice(0, Math.min(typedText.length, current.cmd.length));
  const argsPart = typedText.length > current.cmd.length ? typedText.slice(current.cmd.length) : "";
  const isTyping = typedLen < fullCmd.length;

  return (
    <div className="mkt-workbench">
      <div className="mkt-cmd-list" role="tablist" aria-label="Egregore commands">
        {COMMANDS.map((item) => {
          const active = item.id === current.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`mkt-cmd-tab${active ? " is-active" : ""}`}
              onClick={() => handleSelect(item.id)}
            >
              <span className="mkt-cmd-name">
                <span className="mkt-cmd-pip" aria-hidden="true" />
                {item.cmd}
              </span>
              <span className="mkt-cmd-title">{item.title}</span>
              <span className="mkt-cmd-desc">{item.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="mkt-terminal" role="tabpanel" aria-label={`Example output for ${current.cmd}`}>
        <div className="mkt-term-bar">
          <span className="mkt-term-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>terminal</span>
        </div>

        <div className="mkt-term-body">
          <div className="mkt-term-cmd-line">
            <span className="mkt-term-dim">$ </span>
            <span className="mkt-term-prompt">{cmdPart}</span>
            <span className="mkt-term-soft">{argsPart}</span>
            {isTyping && <span className="mkt-term-cursor" aria-hidden="true" />}
          </div>

          <div className="mkt-term-stream">
            {current.blocks.map((renderBlock, idx) => (
              <div
                key={`${current.id}-${runKey}-${idx}`}
                className={`mkt-term-block${idx < shownBlocks ? " is-shown" : ""}`}
              >
                {renderBlock()}
              </div>
            ))}
          </div>
        </div>

        <div className="mkt-term-foot">
          <span>
            &gt; {current.cmd}
            {!isTyping && shownBlocks >= current.blocks.length && (
              <span className="mkt-term-cursor mkt-term-cursor-idle" aria-hidden="true" />
            )}
          </span>
          <span>&#9889; {current.branch}</span>
        </div>
      </div>
    </div>
  );
}
