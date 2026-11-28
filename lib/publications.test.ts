import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PUBLICATIONS,
  PUBLICATION_BY_SLUG,
  PUBLISHED_ESSAYS,
  getArticleJsonLd,
  getPublicationMetadata,
} from "./publications";

describe("publication graph manifest", () => {
  it("resolves every outbound link to a registered node", () => {
    for (const node of PUBLICATIONS) {
      for (const target of node.linksTo) {
        expect(PUBLICATION_BY_SLUG[target], `${node.slug} -> ${target}`).toBeDefined();
      }
    }
  });

  it("points every OG image to a real file in public/", () => {
    const publicDir = path.resolve(__dirname, "../public");
    for (const node of PUBLICATIONS) {
      const file = path.join(publicDir, node.ogImage.replace(/^\//, ""));
      expect(existsSync(file), `Missing OG image: ${node.ogImage}`).toBe(true);
    }
  });

  it("emits canonical metadata and Article JSON-LD for published essays", () => {
    for (const essay of PUBLISHED_ESSAYS) {
      const meta = getPublicationMetadata(essay.slug);
      expect(meta.alternates?.canonical).toBe(`https://egregore.xyz${essay.href}`);
      const ld = getArticleJsonLd(essay.slug);
      expect(ld).not.toBeNull();
      expect(ld?.["@type"]).toBe("Article");
      expect(ld?.headline).toBe(essay.title);
    }
  });
});
