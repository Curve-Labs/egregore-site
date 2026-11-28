import { PUBLISHED_ESSAYS, SITE_URL } from "@/lib/publications";

export const dynamic = "force-static";

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  const items = PUBLISHED_ESSAYS.filter((e) => e.href)
    .map((e) => {
      const link = `${SITE_URL}${e.href}`;
      const pubDate = e.publishedAt ? new Date(e.publishedAt).toUTCString() : new Date().toUTCString();
      return `    <item>
      <title>${esc(e.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${esc(e.description)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Egregore Research</title>
    <link>${SITE_URL}/research</link>
    <description>Self-contained essays on context gardening, cognitive entropy, sentience mechanisms, and shared minds.</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
