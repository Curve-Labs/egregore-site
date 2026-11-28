"use client";

import { useState } from "react";

interface CommandSpec {
  id: string;
  cmd: string;
  title: string;
  desc: string;
  branch: string;
  render: () => React.ReactNode;
}

const COMMANDS: CommandSpec[] = [
  {
    id: "handoff",
    cmd: "/handoff",
    title: "Carry reasoning, not just diffs",
    desc: "Pass working state, settled decisions, and unresolved threads to a teammate or your future self.",
    branch: "dev/alex/design-tokens",
    render: () => (
      <>
        <span className="mkt-term-prompt">$ /handoff</span>{" "}
        <span className="mkt-term-soft">to mia</span>
        {"\n\n"}
        <span className="mkt-term-accent">&#9998; Handoff recorded</span>
        {"\n\n"}
        <span className="mkt-term-dim">  Settled:</span>
        {"\n  Sovereign ledger/bedrock tokens wired across /research and /docs\n  301 redirect active for legacy Context Gardening URL\n\n"}
        <span className="mkt-term-dim">  Open threads:</span>
        {"\n  "}
        <span className="mkt-term-accent">&rarr;</span>
        {" verify mobile spacing on kinetic figure captions\n  "}
        <span className="mkt-term-accent">&rarr;</span>
        {" audit print stylesheet contrast in dark mode\n\n"}
        <span className="mkt-term-accent">&#10003;</span>{" "}
        <span className="mkt-term-dim">
          committed to memory &middot; Mia&apos;s next session restores this context automatically
        </span>
      </>
    ),
  },
  {
    id: "deep-reflect",
    cmd: "/deep-reflect",
    title: "Surface patterns & blind spots",
    desc: "Read accumulated memory back against a hard question — finding contradictions, convergence, and unanswered gaps.",
    branch: "develop",
    render: () => (
      <>
        <span className="mkt-term-prompt">$ /deep-reflect</span>{" "}
        <span className="mkt-term-soft">&quot;where is our onboarding leaking trust?&quot;</span>
        {"\n\n"}
        <span className="mkt-term-dim">  &#8981; searching shared memory across 42 sessions &amp; 9 interviews...</span>
        {"\n\n"}
        <span className="mkt-term-accent">&#9670; convergence</span>{" "}
        <span className="mkt-term-soft">&middot; 4 sources</span>
        {"\n  Users hesitate before granting write permissions when branch\n  isolation is explained in Git jargon instead of safety outcomes.\n\n"}
        <span className="mkt-term-warn">&#9650; tension</span>{" "}
        <span className="mkt-term-soft">&middot; 2 decisions</span>
        {"\n  Day-one full ingestion conflicts with the Aug 28 boundary gate.\n\n"}
        <span className="mkt-term-note">&#9675; gap</span>{" "}
        <span className="mkt-term-soft">&middot; unanswered</span>
        {"\n  No record defines what can be ingested under NDA before DPA sign-off."}
      </>
    ),
  },
  {
    id: "activity",
    cmd: "/activity",
    title: "See the living board",
    desc: "Open handoffs, recent sessions, and active explorations in one quiet terminal view — without status meetings.",
    branch: "develop",
    render: () => (
      <>
        <span className="mkt-term-prompt">$ /activity</span>
        {"\n\n"}
        <span className="mkt-term-soft">STUDIO EGREGORE &middot; ACTIVITY</span>
        {"\n"}
        <span className="mkt-term-dim">──────────────────────────────────────────────────────</span>
        {"\n"}
        {"3 sessions today. Mia shipped the token migration.\nJordan opened the retrieval evaluation branch.\n\n"}
        <span className="mkt-term-dim">HANDOFFS</span>
        {"\n  "}
        <span className="mkt-term-accent">&bull;</span>
        {" Mia \u2192 you: token audit before preview deploy "}
        <span className="mkt-term-dim">(2h ago)</span>
        {"\n\n"}
        <span className="mkt-term-dim">RECENT SESSIONS</span>
        {"\n  Alex     design-tokens & essay shell\n  Mia      sovereign palette parity\n  Jordan   retrieval latency benchmark\n\n"}
        <span className="mkt-term-dim">QUESTS</span>
        {"\n  website-seo           6 artifacts \u00B7 active\n  sentience-loops      14 artifacts \u00B7 active"}
      </>
    ),
  },
  {
    id: "save",
    cmd: "/save",
    title: "Git hygiene without the ceremony",
    desc: "Stage, format the commit with session provenance, push your isolated workspace, and open or update a PR.",
    branch: "dev/alex/design-tokens",
    render: () => (
      <>
        <span className="mkt-term-prompt">$ /save</span>
        {"\n\n"}
        <span className="mkt-term-dim">  Workspace: dev/alex/design-tokens (isolated worktree)</span>
        {"\n\n  "}
        <span className="mkt-term-accent">&#10003;</span>
        {" 52/52 tests passed\n  "}
        <span className="mkt-term-accent">&#10003;</span>
        {" committed: feat(site): align research & docs onto sovereign theme\n  "}
        <span className="mkt-term-accent">&#10003;</span>
        {" pushed to origin\n\n"}
        <span className="mkt-term-accent">&#10003;</span>{" "}
        <span className="mkt-term-soft">Draft PR #151 updated</span>
        {"\n"}
        <span className="mkt-term-dim">  deploy-preview-151--egregore-core.netlify.app</span>
      </>
    ),
  },
  {
    id: "invite",
    cmd: "/invite",
    title: "Open the soil to teammates",
    desc: "Bring a collaborator into shared memory and coordination rituals from their very first session.",
    branch: "develop",
    render: () => (
      <>
        <span className="mkt-term-prompt">$ /invite</span>{" "}
        <span className="mkt-term-soft">mia@studio.dev</span>
        {"\n\n"}
        <span className="mkt-term-dim">  Preparing workspace access for mia@studio.dev...</span>
        {"\n\n  "}
        <span className="mkt-term-accent">&#10003;</span>
        {" Repository access granted\n  "}
        <span className="mkt-term-accent">&#10003;</span>
        {" Shared memory & search provisioned\n  "}
        <span className="mkt-term-accent">&#10003;</span>
        {" Member profile initialized\n\n"}
        <span className="mkt-term-dim">
          {"  Mia inherits your team's accumulated context from session one."}
        </span>
      </>
    ),
  },
];

export function CommandShowcase() {
  const [activeId, setActiveId] = useState(COMMANDS[0].id);
  const current = COMMANDS.find((c) => c.id === activeId) ?? COMMANDS[0];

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
              onClick={() => setActiveId(item.id)}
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
          <span>claude code &middot; codex &middot; pi</span>
        </div>
        <div className="mkt-term-body">{current.render()}</div>
        <div className="mkt-term-foot">
          <span>{current.cmd}</span>
          <span>branch: {current.branch}</span>
        </div>
      </div>
    </div>
  );
}
