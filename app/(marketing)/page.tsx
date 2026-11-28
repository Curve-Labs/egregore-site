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
            <h1>Towards shared minds</h1>

            <p className="mkt-hero-sub">
              AI-native collaboration is here. Turn the traces of your team&apos;s work into
              persistent collective cognition.
            </p>

            <div className="mkt-cta-group">
              <CopyCommandPill />
              <div className="mkt-hero-links">
                <Link href="/docs">Documentation</Link>
                <Link href="/research">From the lab</Link>
              </div>
            </div>
          </div>
        </section>

        {/* Value Propositions */}
        <section className="mkt-section" aria-label="Core capabilities">
          <div className="mkt-pillars">
            <article className="mkt-pillar">
              <svg className="mkt-pillar-glyph" viewBox="0 0 38 38" fill="none" aria-hidden="true">
                <circle cx="19" cy="19" r="15" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
                <circle cx="19" cy="19" r="8" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
                <circle cx="19" cy="19" r="3" fill="currentColor" />
                <line x1="19" y1="4" x2="19" y2="11" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
              </svg>
              <h3>Organizational cognition</h3>
              <p>
                Every session leaves a trace. Decisions, patterns, and handoffs structured and ready
                to build on &mdash; persistent context beyond individual sessions, compounding into
                institutional knowledge any member, human or AI, can work with.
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
              <h3>Multi-agent continuity</h3>
              <p>
                Human-AI pairs communicating across a rich, shared context space. Handoffs carry not
                just state, but the reasoning that produced it &mdash; enabling speed and situational
                awareness for people, and depth for agents picking up the thread.
              </p>
            </article>

            <article className="mkt-pillar">
              <svg className="mkt-pillar-glyph" viewBox="0 0 38 38" fill="none" aria-hidden="true">
                <circle cx="19" cy="19" r="12" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
                <circle cx="9" cy="11" r="2.2" fill="currentColor" />
                <circle cx="30" cy="25" r="2.2" fill="currentColor" />
                <path d="M10.5 12.2 Q19 16 28.5 23.8" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              <h3>Deep pattern recognition</h3>
              <p>
                Your organization generates more signal than anyone can track. Deep pattern
                recognition makes the invisible visible &mdash; revealing how your team actually
                operates, where it&apos;s converging, and where coordination itself can evolve.
              </p>
            </article>
          </div>
        </section>

        <hr className="mkt-rule" />

        {/* Interactive Command Workbench */}
        <section className="mkt-section" aria-labelledby="commands-heading">
          <div className="mkt-section-head">
            <div className="mkt-section-kicker">Features</div>
            <h2 id="commands-heading">Coordination inside the terminal</h2>
          </div>

          <CommandShowcase />
        </section>

        <hr className="mkt-rule" />

        {/* From the Lab */}
        <section className="mkt-section" aria-labelledby="research-heading">
          <div className="mkt-section-head">
            <div className="mkt-section-kicker">From the Lab</div>
            <h2 id="research-heading">Research &amp; essays</h2>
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
              Forthcoming:{" "}
              {FORTHCOMING_ESSAYS.map((n) => n.title).join(" \u00B7 ")}
            </span>
            <Link href="/research">All research &rarr;</Link>
          </div>
        </section>

        <hr className="mkt-rule" />

        {/* Closing CTA */}
        <section className="mkt-closing">
          <h2>Try it now</h2>
          <p>
            <strong>Draw the magic circle.</strong> One command. Egregore becomes your team&apos;s
            shared brain.
          </p>
          <CopyCommandPill />
        </section>
      </main>

      <footer className="mkt-footer">
        <div className="mkt-footer-inner">
          <span>For enterprise inquiries &mdash; <a href="mailto:info@egregore.xyz">info@egregore.xyz</a></span>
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
          </div>
        </div>
      </footer>
    </>
  );
}
