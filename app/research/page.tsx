import Link from "next/link";
import { FORTHCOMING_ESSAYS, PUBLISHED_ESSAYS } from "@/lib/publications";
import { ThemeToggle } from "@/components/sovereign/ThemeToggle";
import { PublicationGraphCanvas } from "@/components/research/PublicationGraphCanvas";
import { InstallPill } from "@/components/research/InstallPill";

export default function ResearchIndexPage() {
  return (
    <>
      <header className="eg-topbar">
        <div className="eg-topbar-inner">
          <nav className="eg-crumb" aria-label="Breadcrumb">
            <span className="eg-crumb-dot" aria-hidden="true" />
            <Link href="/">egregore</Link>
            <span aria-hidden="true">/</span>
            <span className="eg-crumb-current">research</span>
          </nav>
          <div className="eg-topbar-actions">
            <Link href="/docs" className="eg-nav-link">
              docs
            </Link>
            <Link href="/rss.xml" className="eg-nav-link">
              rss
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="eg-research-index">
        <header className="eg-hero">
          <div className="eg-hero-meta">
            <span>Publication Graph</span>
            <span className="eg-hero-meta-dim">&middot; Egregore Lab</span>
          </div>
          <h1 className="eg-hero-title">Field Notes on Living Memory</h1>
          <p className="eg-hero-sub">
            Short, self-contained essays written to stand on their own and link to one another &mdash; mapping the practice and physics of working with persistent agentic memory.
          </p>
        </header>

        <PublicationGraphCanvas />

        <section aria-labelledby="published-heading">
          <div id="published-heading" className="eg-section-kicker">
            Published
          </div>
          <div className="eg-essay-grid">
            {PUBLISHED_ESSAYS.map((essay) => (
              <Link key={essay.slug} href={essay.href!} className="eg-essay-card">
                <div>
                  <div className="eg-essay-card-meta">
                    {essay.displayDate}
                    {essay.readingTime ? ` · ${essay.readingTime}` : ""}
                  </div>
                  <h2>{essay.title}</h2>
                  <p>{essay.summary}</p>
                </div>
                <div className="eg-essay-card-foot">
                  <span>{essay.author}</span>
                  <span>Read &rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="forthcoming-heading">
          <div id="forthcoming-heading" className="eg-section-kicker">
            In the Graph &middot; Forthcoming
          </div>
          <div className="eg-stub-list">
            {FORTHCOMING_ESSAYS.map((node) => (
              <div key={node.slug} className="eg-stub-card">
                <h3>{node.title}</h3>
                <p>{node.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="eg-colophon">
          <div className="eg-colophon-foot">
            <Link href="/" className="eg-nav-link">
              &larr; egregore.xyz
            </Link>
            <InstallPill />
          </div>
        </footer>
      </main>
    </>
  );
}
