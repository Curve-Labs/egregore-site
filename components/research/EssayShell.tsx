import React from "react";
import Link from "next/link";
import { PUBLICATIONS, PUBLICATION_BY_SLUG, getArticleJsonLd } from "@/lib/publications";
import { SovereignHeader } from "@/components/sovereign/SovereignHeader";
import { ColophonNodeLink, PublicationGraphProvider } from "./GraphLink";
import { InstallPill } from "./InstallPill";

interface EssayShellProps {
  slug: string;
  epigraph?: {
    quote: string;
    cite: string;
  };
  children: React.ReactNode;
}

export function EssayShell({ slug, epigraph, children }: EssayShellProps) {
  const pub = PUBLICATION_BY_SLUG[slug];
  const jsonLd = getArticleJsonLd(slug);
  const others = PUBLICATIONS.filter((p) => p.slug !== slug);

  return (
    <PublicationGraphProvider>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <SovereignHeader active="research" narrow showProgress />

      <main className="eg-essay">
        <header className="eg-hero">
          <div className="eg-hero-meta">
            <Link href="/research" className="eg-hero-back">
              &larr; Research
            </Link>
            <span className="eg-hero-meta-dim">&middot;</span>
            <span>{pub?.kicker ?? "Essay"}</span>
            {pub?.displayDate && (
              <span className="eg-hero-meta-dim">
                &middot; {pub.displayDate}
                {pub.readingTime ? ` \u00B7 ${pub.readingTime}` : ""}
              </span>
            )}
          </div>
          <h1 className="eg-hero-title">{pub?.title ?? slug}</h1>
          {epigraph && (
            <blockquote className="eg-epigraph">
              <p>{epigraph.quote}</p>
              <cite>&mdash; {epigraph.cite}</cite>
            </blockquote>
          )}
        </header>

        <article className="eg-prose">{children}</article>

        <footer className="eg-colophon" aria-label="Connected reading">
          <div>
            <div className="eg-colophon-label">Connected Reading</div>
            <nav className="eg-pub-graph-row">
              <ColophonNodeLink slug={slug} currentSlug={slug} />
              <span className="eg-pub-edge" aria-hidden="true">
                &mdash;
              </span>
              {others.map((node, i) => (
                <React.Fragment key={node.slug}>
                  {i > 0 && (
                    <span className="eg-pub-edge" aria-hidden="true">
                      &middot;
                    </span>
                  )}
                  <ColophonNodeLink slug={node.slug} currentSlug={slug} />
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="eg-colophon-foot">
            <Link href="/research" className="eg-nav-link">
              &larr; all research
            </Link>
            <InstallPill />
          </div>
        </footer>
      </main>
    </PublicationGraphProvider>
  );
}
