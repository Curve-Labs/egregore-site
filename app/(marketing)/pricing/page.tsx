import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing — Egregore",
  description:
    "Start with open-source Egregore. Add connected organizational memory when your team's work needs a shared, durable home.",
  alternates: { canonical: "https://egregore.xyz/pricing" },
  openGraph: {
    type: "website",
    url: "https://egregore.xyz/pricing",
    siteName: "Egregore",
    title: "Pricing — Egregore",
    description:
      "Start with open-source Egregore. Add connected organizational memory when your team's work needs a shared, durable home.",
    images: [{ url: "/og/egregore-sovereign.png", width: 1200, height: 630, alt: "Egregore Pricing" }],
  },
};

const tiers = [
  {
    name: "Free",
    price: "$0",
    cadence: "/ forever",
    note: "Open source",
    description: "A durable shared record, built as your team works.",
    features: [
      "Shared memory that grows with every session",
      "Works across Claude Code, Codex, and Pi",
      "Search everything your team has written",
      "Automated branching, commits, and pull-request hygiene",
      "Render your work as clean shareable artifacts",
      "Community support",
    ],
    cta: "Start free",
    href: "/docs/guides/installation",
    internal: true,
  },
  {
    name: "Connected",
    price: "$500",
    cadence: "/ month · team",
    note: "Hosted organizational memory",
    description:
      "A living organizational memory that connects people, decisions, meetings, and work — restoring the right context into every session.",
    features: [
      "Everything in Free",
      "Connected memory relationships across people, decisions, handoffs, and meetings",
      "Relevant organizational context restored into every session",
      "Bring in existing docs and query them alongside meetings, decisions, and original evidence",
      "See open work, handoffs, questions, and memory growth across the team",
      "Publish permanent, branded surfaces for internal and external work",
      "Slack, Teams, and Telegram connections",
      "Guided setup, migration, and a dedicated support channel",
    ],
    cta: "Get connected",
    href: "mailto:info@egregore.xyz?subject=Egregore%20Connected",
    featured: true,
    internal: false,
  },
  {
    name: "Egregore+",
    price: "Talk to us",
    cadence: "",
    note: "Custom infrastructure",
    description:
      "Your organization’s accumulated way of working, distilled into infrastructure and models you control.",
    features: [
      "Everything in Connected",
      "Your accumulated record distilled into capabilities for your organization",
      "Train, fine-tune, and deploy an open-source model for your team",
      "Memory and runtime deployed on your own infrastructure",
      "Governance, audit, retention, and SSO",
      "Multi-team topology and access scopes",
      "Priority support",
    ],
    cta: "Talk to us",
    href: "mailto:info@egregore.xyz?subject=Egregore%2B",
    internal: false,
  },
];

export default function PricingPage() {
  return (
    <>
      <SiteHeader active="pricing" />

      <main className="pricing-page">
        <div className="pricing-wizard-plate" aria-hidden="true" />
        <header className="pricing-intro">
          <div className="mkt-section-kicker">Plans</div>
          <h1>Start open. Grow into hosted continuity.</h1>
          <p>
            Every tier runs on open, versioned Markdown you own. Move to Connected when your team
            wants hosted services, relationship search, and live channels.
          </p>
        </header>

        <section className="pricing-cards" aria-label="Pricing plans">
          {tiers.map((tier) => (
            <article
              className={`pricing-card${tier.featured ? " pricing-card-featured" : ""}`}
              key={tier.name}
            >
              <div className="pricing-card-top">
                <p className="pricing-tier">{tier.name}</p>
                {tier.featured && (
                  <span className="pricing-badge">
                    <span aria-hidden="true">&#9679;</span> team default
                  </span>
                )}
              </div>

              <div className={`pricing-price${tier.cadence ? "" : " pricing-price-talk"}`}>
                {tier.price}
                {tier.cadence && <span>{tier.cadence}</span>}
              </div>

              <p className="pricing-note">{tier.note}</p>
              <p className="pricing-description">{tier.description}</p>

              <ul className="pricing-features">
                {tier.features.map((feature) => (
                  <li key={feature}>
                    <span className="pricing-check" aria-hidden="true">
                      &#10003;
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {tier.internal ? (
                <Link className="pricing-cta" href={tier.href}>
                  {tier.cta}
                </Link>
              ) : (
                <a className="pricing-cta" href={tier.href}>
                  {tier.cta}
                </a>
              )}
            </article>
          ))}
        </section>

        <footer className="pricing-footer">
          <p>Questions about fit or infrastructure?</p>
          <a href="mailto:info@egregore.xyz">info@egregore.xyz</a>
        </footer>
      </main>
    </>
  );
}
