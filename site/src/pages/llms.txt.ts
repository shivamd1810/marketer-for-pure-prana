// /llms.txt: a plain-text brief for AI assistants and answer engines
// (proposal: https://llmstxt.org). Generated at build time from the same
// label-checked product and ritual data the pages use, so it cannot drift.
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { products, formatPrice } from "../data/products";
import { rituals } from "../data/rituals";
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
  lines.push(`- Made in: ${brand.madeIn} (contract manufacturers; imported finished and sealed from India, never US-manufactured).`);
  lines.push(`- Sold: single bottles on Amazon in the United States, sold by ${brand.legalName} and shipped by Amazon (${brand.amazonStoreUrl}). Three Direct Ritual Boxes ($0.34–$0.46/capsule, free standard US shipping) are offered direct at ${SITE_URL}/rituals/.`);
  lines.push("- Capsules: 100% plant-only vegetable (vegan) capsules on every product — zero animal collagen, zero mineral or metal blends.");
  lines.push(`- Quality & COAs: Batch COAs available on request — ${brand.email}. See ${SITE_URL}/labs/.`);
  lines.push("- Position: Modern plant-based botanical supplements crafted in India (plainly labeled, structure/function only).");
  lines.push(`- Contact: ${brand.email}`);
  lines.push("");
  lines.push("## Direct Ritual Boxes (save up to 23% vs. Amazon singles)");
  lines.push(`- Selector hub: ${SITE_URL}/rituals/`);
  for (const r of rituals) {
    lines.push("");
    lines.push(`### ${r.title}`);
    lines.push(`- Page: ${SITE_URL}/${r.slug}/`);
    lines.push(`- Target: ${r.targetLine}`);
    lines.push(`- 3-Bottle Complete Trio (180 vegan caps, Amazon ${r.amazonTrioFormatted}): ${r.plans.trio_sub.priceFormatted} Sub & Save (${r.plans.trio_sub.perCap}, save ${r.plans.trio_sub.savings}) / ${r.plans.trio_once.priceFormatted} one-time (${r.plans.trio_once.perCap}).`);
    lines.push(`- 2-Bottle Essentials Duo (120 vegan caps, Amazon ${r.amazonDuoFormatted}): ${r.plans.duo_sub.priceFormatted} Sub & Save (${r.plans.duo_sub.perCap}, save ${r.plans.duo_sub.savings}) / ${r.plans.duo_once.priceFormatted} one-time (${r.plans.duo_once.perCap}).`);
    lines.push(`- Ashwagandha note: ${r.ashwagandhaNote}.`);
    lines.push("- Packaging note: collector's box shown for presentation; initial direct test orders ship in protective unbranded packaging.");
  }
  lines.push("");
  lines.push("## Products (ingredients and amounts per serving, from the label)");
  for (const p of products) {
    lines.push("");
    lines.push(`### ${brand.name} ${p.name}`);
    lines.push(`- Page: ${SITE_URL}/products/${p.slug}/`);
    lines.push(`- Retail price (Amazon US): ${formatPrice(p.price)} (${p.costPerCapsule})`);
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
  lines.push(`- [Batch Purity & COAs](${SITE_URL}/labs/): Crafted in India, lot-tracked, batch COAs available by email`);
  lines.push(`- [Compare All 3 Ritual Boxes](${SITE_URL}/rituals/): Balance, Glow & Calm; Vegan Beauty & Defense; Calm Focus & Longevity`);
  lines.push(`- [All products](${SITE_URL}/products/)`);
  lines.push("");
  lines.push(`*${FDA_DISCLAIMER}`);
  lines.push("");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
