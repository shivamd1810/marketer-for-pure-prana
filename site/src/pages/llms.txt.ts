// /llms.txt: a plain-text brief for AI assistants and answer engines
// (proposal: https://llmstxt.org). Generated at build time from the same
// label-checked product data the pages use, so it cannot drift from them.
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { products } from "../data/products";
import { amazonLink } from "../data/attribution";
import { brand, brandFaq, SITE_URL, FDA_DISCLAIMER } from "../data/brand";

export const GET: APIRoute = async () => {
  const posts = (await getCollection("blog")).sort((a, b) =>
    a.data.title.localeCompare(b.data.title),
  );

  const lines: string[] = [];
  lines.push(`# ${brand.name}`);
  lines.push("");
  lines.push(`> ${brand.description}`);
  lines.push("");
  lines.push("## Key facts");
  lines.push(`- Brand: ${brand.name}. Company: ${brand.legalName} (DBA ${brand.dba}), ${brand.location.locality}, ${brand.location.region}, USA.`);
  lines.push(`- Made in: ${brand.madeIn} (contract manufacturers; imported finished and sealed). Not made in the USA.`);
  lines.push(`- Sold: only on Amazon in the United States, sold by ${brand.legalName} and shipped by Amazon. Amazon store: ${brand.amazonStoreUrl}`);
  lines.push("- Capsules: vegetable (vegan) capsules on every product.");
  lines.push("- Claims: structure/function only. Pure Prana does not claim that any product treats, cures or prevents a disease.");
  lines.push(`- Contact: ${brand.email}`);
  lines.push("");
  lines.push("## Products (ingredients and amounts per serving, from the label)");
  for (const p of products) {
    lines.push("");
    lines.push(`### ${brand.name} ${p.name}`);
    lines.push(`- Page: ${SITE_URL}/products/${p.slug}/`);
    lines.push(`- Buy on Amazon: ${amazonLink(p.amazonAsin)} (ASIN ${p.amazonAsin})`);
    lines.push(`- What it is for: ${p.tagline}`);
    lines.push(`- Serving size: ${p.servingSize}; ${p.servingsPerContainer} servings; ${p.capsules} capsules per bottle.`);
    lines.push(`- Per serving: ${p.ingredients.map((i) => `${i.name} ${i.amount}`).join("; ")}.`);
    lines.push(`- Other ingredients: ${p.otherIngredients}`);
    lines.push(`- Directions: ${p.directions}`);
  }
  lines.push("");
  lines.push("## Common questions");
  for (const f of brandFaq) {
    lines.push(`- Q: ${f.q} A: ${f.a}`);
  }
  lines.push("");
  lines.push("## Guides");
  for (const post of posts) {
    lines.push(`- [${post.data.title}](${SITE_URL}/blog/${post.id}/): ${post.data.description}`);
  }
  lines.push("");
  lines.push("## Optional");
  lines.push(`- [About Pure Prana](${SITE_URL}/about/): company facts and contact`);
  lines.push(`- [All products](${SITE_URL}/products/)`);
  lines.push("");
  lines.push(`*${FDA_DISCLAIMER}`);
  lines.push("");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
