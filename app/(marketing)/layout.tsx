import type { Metadata } from "next";
import Script from "next/script";
import { ThemeScript } from "@/components/sovereign/ThemeScript";
import "../sovereign.css";
import "@/components/marketing/marketing.css";

const SITE_URL = "https://egregore.xyz";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Egregore — Persistent Shared Memory for Claude Code, Codex & Pi",
  description:
    "Context gardening and durable, Git-backed shared memory for Claude Code, Codex, and Pi. Turn daily human-AI work into compounding memory across sessions and teams.",
  keywords: [
    "Egregore",
    "Claude Code memory",
    "Codex memory",
    "context gardening",
    "persistent AI memory",
    "shared agent memory",
    "AI team collaboration",
    "Git-backed memory",
  ],
  alternates: {
    canonical: SITE_URL,
    types: {
      "application/rss+xml": `${SITE_URL}/rss.xml`,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Egregore",
    title: "Egregore — Persistent Shared Memory for Claude Code, Codex & Pi",
    description:
      "Context gardening and durable, Git-backed shared memory across sessions, tools, and teams.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Egregore — Towards shared minds",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Egregore — Persistent Shared Memory for Claude Code, Codex & Pi",
    description:
      "Context gardening and durable, Git-backed shared memory for Claude Code, Codex, and Pi.",
    images: ["/og-image.png"],
  },
};

const SITE_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Egregore",
    url: SITE_URL,
    logo: `${SITE_URL}/favicon-512.png`,
    sameAs: [
      "https://github.com/egregore-labs/egregore",
      "https://x.com/egregore_xyz",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Egregore",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "macOS, Linux",
    url: SITE_URL,
    description:
      "Open-source, Git-backed shared memory and context gardening environment for Claude Code, Codex, and Pi.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  },
];

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="ledger"
      data-theme-pair="sovereign"
      data-theme-mode="auto"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,200..600;1,9..144,200..500&family=Hanken+Grotesk:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />
      </head>
      <body className="eg-marketing-body">
        {children}
        <Script src="https://scripts.simpleanalyticscdn.com/latest.js" strategy="afterInteractive" />
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://queue.simpleanalyticscdn.com/noscript.gif"
            alt=""
            referrerPolicy="no-referrer-when-downgrade"
          />
        </noscript>
      </body>
    </html>
  );
}
