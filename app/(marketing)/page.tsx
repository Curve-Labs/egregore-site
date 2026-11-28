import Link from "next/link";
import { FORTHCOMING_ESSAYS, PUBLISHED_ESSAYS } from "@/lib/publications";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { HeroFieldCanvas } from "@/components/marketing/HeroFieldCanvas";
import { CopyCommandPill } from "@/components/marketing/CopyCommandPill";
import { CommandShowcase } from "@/components/marketing/CommandShowcase";

export default function HomePage() {
  return (
    <>
      <SiteHeader active="home" />

      <main>
        {/* Hero */}
        <section className="mkt-hero">
          <HeroFieldCanvas />
          <div className="mkt-hero-inner">
            <div className="mkt-kicker">
              <span className="mkt-kicker-dot" aria-hidden="true" />
              <span>Claude Code &middot; Codex &middot; Pi</span>
            </div>

            <h1>Towards shared minds</h1>

            <p className="mkt-hero-sub">
              An open, Git-backed environment shaped around the physics of context gardening &mdash;
              turning the traces of human-AI work into compounding memory across sessions and teams.
            </p>

            <div className="mkt-cta-group">
              <CopyCommandPill />
              <div className="mkt-hero-links">
                <Link href="/research/context-gardening">Read Context Gardening &rarr;</Link>
                <Link href="/docs/guides/installation">Installation guide</Link>
                <Link href="/research">Publication graph</Link>
              </div>
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section className="mkt-section" aria-labelledby="pillars-heading">
          <div className="mkt-section-head">
            <div className="mkt-section-kicker">The Physics</div>
            <h2 id="pillars-heading">Memory that compounds through use</h2>
            <p>
              Plain, versioned Markdown underneath; lightweight coordination rituals at the edges.
              Work once, keep provenance intact, and let future sessions inherit real judgment.
            </p>
          </div>

          <div className="mkt-pillars">
            <article className="mkt-pillar">
              <svg className="mkt-pillar-glyph" viewBox="0 0 38 38" fill="none" aria-hidden="true">
                <circle cx="19" cy="19" r="15" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
                <circle cx="19" cy="19" r="8" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
                <circle cx="19" cy="19" r="3" fill="currentColor" />
                <line x1="19" y1="4" x2="19" y2="11" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
              </svg>
              <h3>Context gardening</h3>
              <p>
                Capture happens in motion. Decisions, dead ends, and working models accumulate in
                open Markdown before anyone knows which trace a future question will render
                indispensable.
              </p>
            </article>

            <article className="mkt-pillar">
              <svg className="mkt-pillar-glyph" viewBox="0 0 38 38" fill="none" aria-hidden="true">
                <circle cx="10" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="28" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="19" cy="27" r="4" fill="currentColor" />
                <path d="M12.5 14.5 L17 23.5 M25.5 14.5 L21 23.5" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
                <path d="M13.5 12 H24.5" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 3" opacity="0.5" />
              </svg>
              <h3>Multi-harness continuity</h3>
              <p>
                Run Claude Code, Codex, or Pi against the same living ground. Handoffs carry
                reasoning, trade-offs, and open threads cleanly across sessions, branches, and
                teammates.
              </p>
            </article>

            <article className="mkt-pillar">
              <svg className="mkt-pillar-glyph" viewBox="0 0 38 38" fill="none" aria-hidden="true">
                <circle cx="19" cy="19" r="12" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
                <circle cx="9" cy="11" r="2.2" fill="currentColor" />
                <circle cx="30" cy="25" r="2.2" fill="currentColor" />
                <path d="M10.5 12.2 Q19 16 28.5 23.8" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              <h3>Reflective tending</h3>
              <p>
                Separate deterministic, bounded search from intelligence. Surface forgotten
                adjacencies, contradictions, and unanswered gaps before speed turns into cognitive
                entropy.
              </p>
            </article>
          </div>
        </section>

        <hr className="mkt-rule" />

        {/* Interactive Command Workbench */}
        <section className="mkt-section" aria-labelledby="rituals-heading">
          <div className="mkt-section-head">
            <div className="mkt-section-kicker">Workflows</div>
            <h2 id="rituals-heading">Coordination inside the terminal</h2>
            <p>
              Five lightweight verbs turn everyday sessions into durable, searchable memory without
              asking anyone to maintain a separate wiki.
            </p>
          </div>

          <CommandShowcase />
        </section>

        <hr className="mkt-rule" />

        {/* From the Lab — Publication Graph */}
        <section className="mkt-section" aria-labelledby="research-heading">
          <div className="mkt-section-head">
            <div className="mkt-section-kicker">From the Lab</div>
            <h2 id="research-heading">The publication graph</h2>
            <p>
              Short, self-contained essays on context gardening, cognitive entropy, and shared
              minds &mdash; written to stand on their own and link together.
            </p>
          </div>

          <div className="mkt-research-grid">
            {PUBLISHED_ESSAYS.map((essay) => (
              <Link key={essay.slug} href={essay.href!} className="mkt-essay-card">
                <div>
                  <div className="mkt-essay-meta">
                    {essay.displayDate}
                    {essay.readingTime ? ` \u00B7 ${essay.readingTime}` : ""}
                  </div>
                  <h3>{essay.title}</h3>
                  <p>{essay.summary}</p>
                </div>
                <div className="mkt-essay-foot">
                  <span>{essay.author}</span>
                  <span>Read essay &rarr;</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mkt-graph-strip">
            <span>
              Forthcoming in the graph:{" "}
              {FORTHCOMING_ESSAYS.map((n) => n.title).join(" \u00B7 ")}
            </span>
            <Link href="/research">Explore the full graph &rarr;</Link>
          </div>
        </section>

        <hr className="mkt-rule" />

        {/* Closing CTA */}
        <section className="mkt-closing">
          <h2>Start tending the soil</h2>
          <p>
            Every garden begins with an accumulative substrate. Open-source, local-first, and ready
            in one command.
          </p>
          <CopyCommandPill />
        </section>
      </main>

      <footer className="mkt-footer">
        <div className="mkt-footer-inner">
          <span>Egregore &middot; Open-source organizational memory</span>
          <div className="mkt-footer-links">
            <Link href="/research">research</Link>
            <Link href="/docs">docs</Link>
            <Link href="/pricing">pricing</Link>
            <Link href="/llms.txt">llms.txt</Link>
            <a
              href="https://github.com/egregore-labs/egregore"
              target="_blank"
              rel="noopener noreferrer"
            >
              github
            </a>
            <a href="https://x.com/egregore_xyz" target="_blank" rel="noopener noreferrer">
              x
            </a>
            <a href="mailto:info@egregore.xyz">info@egregore.xyz</a>
          </div>
        </div>
      </footer>
    </>
  );
}
