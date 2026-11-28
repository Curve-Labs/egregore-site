import type { Metadata } from "next";
import Script from "next/script";
import { ThemeScript } from "@/components/sovereign/ThemeScript";
import "../sovereign.css";
import "@/components/sovereign/header.css";
import "@/components/research/research.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://egregore.xyz"),
  title: {
    default: "Research — Egregore",
    template: "%s",
  },
  description:
    "Self-contained essays on context gardening, cognitive entropy, sentience mechanisms, and shared minds from Egregore.",
  alternates: {
    canonical: "https://egregore.xyz/research",
    types: {
      "application/rss+xml": "https://egregore.xyz/rss.xml",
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
    url: "https://egregore.xyz/research",
    siteName: "Egregore",
    title: "Research — Egregore",
    description:
      "Self-contained essays on context gardening, cognitive entropy, sentience mechanisms, and shared minds.",
    images: [{ url: "/og/v2/research.png", width: 1200, height: 630, alt: "Egregore Research" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Research — Egregore",
    description:
      "Self-contained essays on context gardening, cognitive entropy, sentience mechanisms, and shared minds.",
    images: ["/og/v2/research.png"],
  },
};

export default function ResearchLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="ledger" data-theme-pair="sovereign" data-theme-mode="auto" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,200..600;1,9..144,200..500&family=Hanken+Grotesk:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="eg-research-body">
        {children}
        <Script src="https://scripts.simpleanalyticscdn.com/latest.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
