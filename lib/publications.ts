import type { Metadata } from "next";

export type PublicationStatus = "published" | "forthcoming";

export interface PublicationNode {
  slug: string;
  href: string | null;
  title: string;
  shortTitle: string;
  kicker: string;
  status: PublicationStatus;
  publishedAt?: string;
  displayDate?: string;
  author: string;
  readingTime?: string;
  summary: string;
  description: string;
  ogImage: string;
  keywords: string[];
  linksTo: string[];
  graphPos: { x: number; y: number };
}

export const SITE_URL = "https://egregore.xyz";

export const PUBLICATIONS: PublicationNode[] = [
  {
    slug: "context-gardening",
    href: "/research/context-gardening",
    title: "Context Gardening",
    shortTitle: "Context Gardening",
    kicker: "Essay · Field Note",
    status: "published",
    publishedAt: "2026-11-28",
    displayDate: "Nov 2026",
    author: "Cem Dagdelen",
    readingTime: "5 min read",
    summary:
      "A slower craft for thinking alongside intelligent machines — tending memory as a living metabolism of traces, pruning, and unforeseen adjacency rather than packing windows in advance.",
    description:
      "Context gardening is a practice of organic capture, accumulation, distillation, and sense-making — an alternative to top-down context engineering for single-player and shared AI work.",
    ogImage: "/og/v2/context-gardening.png",
    keywords: [
      "context gardening",
      "context engineering",
      "persistent AI memory",
      "Claude Code memory",
      "Codex memory",
      "agentic workflows",
      "cognitive entropy",
      "Egregore",
    ],
    linksTo: ["cognitive-entropy", "sentience-mechanisms", "towards-shared-minds"],
    graphPos: { x: 0.28, y: 0.46 },
  },
  {
    slug: "towards-shared-minds",
    href: "/research/towards-shared-minds",
    title: "Towards Shared Minds",
    shortTitle: "Shared Minds",
    kicker: "Essay · Founding Dispatch",
    status: "published",
    publishedAt: "2026-02-14",
    displayDate: "Feb 2026",
    author: "Cem Dagdelen",
    readingTime: "6 min read",
    summary:
      "When solitary terminals open onto common ground, context begins to compound across people and sessions — turning single-player capability into a shared, evolving intelligence.",
    description:
      "Groups who share persistent context and frontier AI capabilities will be the most significant force in AI-native production. On Egregore, heteronoetic coordination, and shared memory.",
    ogImage: "/og/v2/towards-shared-minds.png",
    keywords: [
      "towards shared minds",
      "multiplayer AI",
      "shared memory for teams",
      "Claude Code multiplayer",
      "Codex team memory",
      "collective cognition",
      "Egregore",
    ],
    linksTo: ["context-gardening", "cognitive-entropy"],
    graphPos: { x: 0.74, y: 0.28 },
  },
  {
    slug: "cognitive-entropy",
    href: null,
    title: "Cognitive Entropy",
    shortTitle: "Cognitive Entropy",
    kicker: "Linked Essay · Forthcoming",
    status: "forthcoming",
    author: "Cem Dagdelen",
    summary:
      "The steady disordering of a system’s interior life under speed pressure — why some substrates amplify decay while others regulate it.",
    description:
      "The steady disordering of a system’s interior life under speed pressure.",
    ogImage: "/og/v2/research.png",
    keywords: ["cognitive entropy", "context rot", "organizational memory"],
    linksTo: ["context-gardening", "sentience-mechanisms"],
    graphPos: { x: 0.54, y: 0.74 },
  },
  {
    slug: "sentience-mechanisms",
    href: null,
    title: "Sentience Mechanisms",
    shortTitle: "Sentience Mechanisms",
    kicker: "Linked Essay · Forthcoming",
    status: "forthcoming",
    author: "Cem Dagdelen",
    summary:
      "How reflexive capture and reflective tending close into quiet feedback loops that notice drift, surface forgotten threads, and mark what the archive cannot yet answer.",
    description:
      "Quiet feedback loops that register drift, surface forgotten threads, and draw attention where memory needs care.",
    ogImage: "/og/v2/research.png",
    keywords: ["sentience mechanisms", "reflective tending", "agentic memory"],
    linksTo: ["context-gardening", "cognitive-entropy"],
    graphPos: { x: 0.78, y: 0.68 },
  },
];

export const PUBLICATION_BY_SLUG: Record<string, PublicationNode> = Object.fromEntries(
  PUBLICATIONS.map((p) => [p.slug, p]),
);

export const PUBLISHED_ESSAYS = PUBLICATIONS.filter((p) => p.status === "published");
export const FORTHCOMING_ESSAYS = PUBLICATIONS.filter((p) => p.status === "forthcoming");

export function getPublicationMetadata(slug: string): Metadata {
  const pub = PUBLICATION_BY_SLUG[slug];
  if (!pub) {
    return { title: "Research — Egregore" };
  }
  const canonical = pub.href ? `${SITE_URL}${pub.href}` : `${SITE_URL}/research`;
  return {
    title: `${pub.title} — Egregore`,
    description: pub.description,
    keywords: pub.keywords,
    authors: [{ name: pub.author }],
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: "Egregore",
      title: `${pub.title} — Egregore`,
      description: pub.description,
      publishedTime: pub.publishedAt,
      authors: [pub.author],
      images: [
        {
          url: pub.ogImage,
          width: 1200,
          height: 630,
          alt: `${pub.title} — Egregore`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${pub.title} — Egregore`,
      description: pub.description,
      images: [pub.ogImage],
    },
  };
}

export function getArticleJsonLd(slug: string) {
  const pub = PUBLICATION_BY_SLUG[slug];
  if (!pub || !pub.href) return null;
  const url = `${SITE_URL}${pub.href}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: pub.title,
    description: pub.description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: `${SITE_URL}${pub.ogImage}`,
    datePublished: pub.publishedAt,
    dateModified: pub.publishedAt,
    author: {
      "@type": "Person",
      name: pub.author,
    },
    publisher: {
      "@type": "Organization",
      name: "Egregore",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/favicon-512.png`,
      },
    },
  };
}
