"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PUBLICATION_BY_SLUG, type PublicationNode } from "@/lib/publications";

interface PopoverState {
  node: PublicationNode | null;
  left: number;
  top: number;
  open: boolean;
}

interface GraphContextValue {
  show: (slug: string, el: HTMLElement) => void;
  scheduleHide: () => void;
}

const GraphContext = createContext<GraphContextValue | null>(null);

export function PublicationGraphProvider({ children }: { children: React.ReactNode }) {
  const [pop, setPop] = useState<PopoverState>({ node: null, left: 0, top: 0, open: false });
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((slug: string, el: HTMLElement) => {
    const node = PUBLICATION_BY_SLUG[slug];
    if (!node) return;
    if (hideTimer.current) clearTimeout(hideTimer.current);

    const rect = el.getBoundingClientRect();
    const popW = Math.min(320, window.innerWidth - 32);
    const left = Math.max(16, Math.min(rect.left + rect.width / 2 - popW / 2, window.innerWidth - popW - 16));
    let top = rect.bottom + 10;
    if (top + 150 > window.innerHeight) {
      top = Math.max(16, rect.top - 142);
    }
    setPop({ node, left, top, open: true });
  }, []);

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setPop((prev) => ({ ...prev, open: false }));
    }, 180);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-graph-node]") && !target?.closest(".eg-node-popover")) {
        setPop((prev) => (prev.open ? { ...prev, open: false } : prev));
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  return (
    <GraphContext.Provider value={{ show, scheduleHide }}>
      {children}
      <div
        className={`eg-node-popover${pop.open ? " is-open" : ""}`}
        style={{ left: pop.left, top: pop.top }}
        role="dialog"
        aria-hidden={!pop.open}
        onMouseEnter={() => {
          if (hideTimer.current) clearTimeout(hideTimer.current);
        }}
        onMouseLeave={scheduleHide}
      >
        {pop.node && (
          <>
            <div className="eg-node-popover-kicker">{pop.node.kicker}</div>
            <div className="eg-node-popover-title">{pop.node.title}</div>
            <div className="eg-node-popover-body">{pop.node.summary}</div>
            {pop.node.href && (
              <Link href={pop.node.href} className="eg-node-popover-cta">
                Read essay &rarr;
              </Link>
            )}
          </>
        )}
      </div>
    </GraphContext.Provider>
  );
}

export function GraphLink({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  const ctx = useContext(GraphContext);
  const node = PUBLICATION_BY_SLUG[slug];
  const isPublished = Boolean(node?.href);

  const handlers = {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => ctx?.show(slug, e.currentTarget),
    onFocus: (e: React.FocusEvent<HTMLElement>) => ctx?.show(slug, e.currentTarget),
    onMouseLeave: () => ctx?.scheduleHide(),
    onBlur: () => ctx?.scheduleHide(),
  };

  if (node?.href) {
    return (
      <Link
        href={node.href}
        className="eg-graph-link is-published"
        data-graph-node={slug}
        {...handlers}
      >
        {children}
      </Link>
    );
  }

  return (
    <a
      href={`#node-${slug}`}
      className={`eg-graph-link${isPublished ? " is-published" : ""}`}
      data-graph-node={slug}
      onClick={(e) => {
        e.preventDefault();
        ctx?.show(slug, e.currentTarget);
      }}
      {...handlers}
    >
      {children}
    </a>
  );
}

export function ColophonNodeLink({
  slug,
  currentSlug,
}: {
  slug: string;
  currentSlug: string;
}) {
  const ctx = useContext(GraphContext);
  const node = PUBLICATION_BY_SLUG[slug];
  if (!node) return null;

  if (slug === currentSlug) {
    return (
      <span className="eg-pub-node is-here">
        <span className="eg-pub-node-glyph" aria-hidden="true" />
        {node.shortTitle}
      </span>
    );
  }

  const handlers = {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => ctx?.show(slug, e.currentTarget),
    onFocus: (e: React.FocusEvent<HTMLElement>) => ctx?.show(slug, e.currentTarget),
    onMouseLeave: () => ctx?.scheduleHide(),
    onBlur: () => ctx?.scheduleHide(),
  };

  if (node.href) {
    return (
      <Link
        href={node.href}
        className="eg-pub-node is-published"
        data-graph-node={slug}
        {...handlers}
      >
        <span className="eg-pub-node-glyph" aria-hidden="true" />
        {node.shortTitle}
      </Link>
    );
  }

  return (
    <a
      href={`#node-${slug}`}
      className="eg-pub-node is-forthcoming"
      data-graph-node={slug}
      onClick={(e) => {
        e.preventDefault();
        ctx?.show(slug, e.currentTarget);
      }}
      {...handlers}
    >
      <span className="eg-pub-node-glyph" aria-hidden="true" />
      {node.shortTitle}
    </a>
  );
}
