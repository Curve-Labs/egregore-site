import Link from "next/link";
import { FORTHCOMING_ESSAYS, PUBLISHED_ESSAYS } from "@/lib/publications";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { CopyCommandPill } from "@/components/marketing/CopyCommandPill";
import { CommandShowcase } from "@/components/marketing/CommandShowcase";

const ESSAY_PLATES: Record<string, string> = {
  "context-gardening": "/plates/context-gardening.png",
  "towards-shared-minds": "/plates/shared-minds.png",
};

export default function HomePage() {
  return (
    <>
      <SiteHeader active="home" />

      <main>
        {/* Hero with Antique Copperplate Crags & Desire Path */}
        <section className="mkt-hero">
          <div className="mkt-hero-crags" aria-hidden="true" />
          <div className="mkt-hero-veil" aria-hidden="true" />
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

        {/* Value Propositions with Renaissance Woodcut Engravings */}
        <section className="mkt-section" aria-label="Core capabilities">
          <div className="mkt-pillars">
            <article className="mkt-pillar">
              <span
                className="eg-plate mkt-pillar-plate"
                aria-hidden="true"
                style={{
                  WebkitMaskImage: 'url("/plates/icon-organize.png")',
                  maskImage: 'url("/plates/icon-organize.png")',
                }}
              />
              <h3>Organizational cognition</h3>
              <p>
                Every session leaves a trace. Decisions, patterns, and handoffs structured and ready
                to build on &mdash; persistent context beyond individual sessions, compounding into
                institutional knowledge any member, human or AI, can work with.
              </p>
            </article>

            <article className="mkt-pillar">
              <span
                className="eg-plate mkt-pillar-plate"
                aria-hidden="true"
                style={{
                  WebkitMaskImage: 'url("/plates/icon-multi.png")',
                  maskImage: 'url("/plates/icon-multi.png")',
                }}
              />
              <h3>Multi-agent continuity</h3>
              <p>
                Human-AI pairs communicating across a rich, shared context space. Handoffs carry not
                just state, but the reasoning that produced it &mdash; enabling speed and situational
                awareness for people, and depth for agents picking up the thread.
              </p>
            </article>

            <article className="mkt-pillar">
              <span
                className="eg-plate mkt-pillar-plate"
                aria-hidden="true"
                style={{
                  WebkitMaskImage: 'url("/plates/icon-deep.png")',
                  maskImage: 'url("/plates/icon-deep.png")',
                }}
              />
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

        {/* Interactive Streaming Command Workbench */}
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
            {PUBLISHED_ESSAYS.map((essay) => {
              const plate = ESSAY_PLATES[essay.slug];
              return (
                <Link key={essay.slug} href={essay.href!} className="mkt-essay-card">
                  <div>
                    <div className="mkt-essay-card-head">
                      <div>
                        <div className="mkt-essay-meta">
                          {essay.displayDate}
                          {essay.readingTime ? ` \u00B7 ${essay.readingTime}` : ""}
                        </div>
                        <h3>{essay.title}</h3>
                      </div>
                      {plate && (
                        <span
                          className="eg-plate mkt-essay-emblem"
                          aria-hidden="true"
                          style={{
                            WebkitMaskImage: `url("${plate}")`,
                            maskImage: `url("${plate}")`,
                          }}
                        />
                      )}
                    </div>
                    <p>{essay.summary}</p>
                  </div>
                  <div className="mkt-essay-foot">
                    <span>{essay.author}</span>
                    <span>Read essay &rarr;</span>
                  </div>
                </Link>
              );
            })}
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

        {/* Closing Magic Circle Wizardcraft Banner */}
        <section className="mkt-closing">
          <h2>Try it now</h2>
          <p>
            <strong>Draw the magic circle.</strong> One command. Egregore becomes your shared brain.
          </p>

          <div className="mkt-circle-stage">
            <div className="mkt-circle-visual">
              <div className="mkt-circle-aura" aria-hidden="true" />
              <div className="mkt-circle-video-wrap" aria-hidden="true">
                <video
                  className="mkt-circle-video"
                  src="/plates/magic-circle-loop.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                />
                <div className="mkt-circle-tint" />
              </div>
              <div className="mkt-circle-plate-fallback" aria-hidden="true" />
            </div>
            <div className="mkt-circle-cta">
              <CopyCommandPill />
            </div>
          </div>
        </section>
      </main>

      <footer className="mkt-footer">
        <div className="mkt-footer-inner">
          <span>
            For enterprise inquiries &mdash; <a href="mailto:info@egregore.xyz">info@egregore.xyz</a>
          </span>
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
