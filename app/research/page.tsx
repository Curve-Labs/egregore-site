import Link from "next/link";
import { FORTHCOMING_ESSAYS, PUBLISHED_ESSAYS } from "@/lib/publications";
import { SovereignHeader } from "@/components/sovereign/SovereignHeader";
import { PublicationGraphCanvas } from "@/components/research/PublicationGraphCanvas";
import { InstallPill } from "@/components/research/InstallPill";

export default function ResearchIndexPage() {
  return (
    <>
      <SovereignHeader active="research" narrow />

      <main className="eg-research-index">
        <header className="eg-hero">
          <div className="eg-hero-meta">
            <span>From the Lab</span>
            <span className="eg-hero-meta-dim">&middot; Egregore Research</span>
          </div>
          <h1 className="eg-hero-title">Research &amp; Field Notes</h1>
          <p className="eg-hero-sub">
            Short, self-contained essays written to stand on their own and connect to one another.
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
            Forthcoming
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
