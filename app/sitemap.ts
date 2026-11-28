import type { MetadataRoute } from "next";
import { source } from "@/lib/source";
import { PUBLISHED_ESSAYS, SITE_URL } from "@/lib/publications";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-11-28");

  const core: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_URL}/research`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/docs`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
  ];

  const essays: MetadataRoute.Sitemap = PUBLISHED_ESSAYS.filter((e) => e.href).map((e) => ({
    url: `${SITE_URL}${e.href}`,
    lastModified: e.publishedAt ? new Date(e.publishedAt) : now,
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const docs: MetadataRoute.Sitemap = source
    .getPages()
    .filter((p) => p.url !== "/docs")
    .map((p) => ({
      url: `${SITE_URL}${p.url}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  return [...core, ...essays, ...docs];
}
