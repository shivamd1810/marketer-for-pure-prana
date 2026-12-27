// Config-driven Creative-to-Landing-Page variants for /r/[variant]/ paid funnels.
// All prices, SKUs, Supplement Facts, and ritual data come strictly from
// src/data/rituals.ts (zero price/label drift).
//
// Strict compliance rules:
// - Neutral URL slugs (ZERO health/disease terms in slugs).
// - Every /r/[variant]/ page renders with noindex={true} so paid pages never
//   cannibalize organic SEO pages.
// - ZERO "Traditional Ayurveda" / "Crafted in Ayurveda" / "birthplace of Ayurveda".
// - ZERO "medicine" or "cure" outside the mandatory FDA DSHEA disclaimer.
// - Use Case 2 (plant-*): ZERO hormone words anywhere.
// - Use Case 3 (longevity-*): gender-neutral 35-65; ZERO hormone, blood-pressure,
//   cold, flu, or COVID words anywhere.
// - Per-capsule pricing only (NEVER "/day" pricing badges).

import type { RitualKey, RitualSlug } from "./rituals";

export interface CampaignVariant {
  slug: string;
  ritual: RitualKey;
  ritualSlug: RitualSlug;
  hookId: string;
  campaign: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  headline: string;
  subhead: string;
  angleProofStrip: [string, string, string];
  defaultBox: "trio" | "duo";
  defaultFreq: "sub" | "once";
  ctaVerb: "Start" | "Try" | "Claim" | "Order";
  priorityFaqIndex?: number;
}

export const CAMPAIGN_LANDING_VARIANTS: CampaignVariant[] = [
  // ===========================================================================
  // Campaign 1 — Balance, Glow & Calm (pp_glow60_s1_d7 · Women 25–55+)
  // ===========================================================================
  {
    slug: "glow-shelf",
    ritual: "glow",
    ritualSlug: "daily-glow-ritual",
    hookId: "G01",
    campaign: "pp_glow60_s1_d7",
    seoTitle: "3 Bottles, One Simple 60-Day Shelf | Pure Prana",
    seoDescription:
      "Replace cluttered powders with 3 clean plant-based vegan capsule bottles crafted in India. Save $20.85 vs. Amazon ($0.38/capsule). Free US shipping.",
    eyebrow: "Women's Daily Ritual · 3 Bottles, One Shelf",
    headline: "Three Bottles. One Calm 60-Day Morning Shelf.",
    subhead:
      "Replace messy scoops and sugary gummies with one straightforward plant-based routine: Shatavari & Ashwagandha, L-Glutathione & Vegan Collagen Builder, and stimulant-free Bacopa.*",
    angleProofStrip: [
      "3 sealed bottles · 180 vegan caps",
      "$0.38/cap · Save $20.85 vs. Amazon",
      "Crafted in India · Free US shipping",
    ],
    defaultBox: "trio",
    defaultFreq: "sub",
    ctaVerb: "Start",
    priorityFaqIndex: 0,
  },
  {
    slug: "glow-label",
    ritual: "glow",
    ritualSlug: "daily-glow-ritual",
    hookId: "G02",
    campaign: "pp_glow60_s1_d7",
    seoTitle: "Read Every Milligram — Crafted in India | Pure Prana",
    seoDescription:
      "Zero proprietary blends. Every extract and milligram printed plainly straight from our Supplement Facts labels. Direct Trio $69 ($0.38/cap).",
    eyebrow: "Full Label Truth · Crafted in India",
    headline: "Read Every Milligram. Zero Proprietary Blends.",
    subhead:
      "Every extract is listed plainly from the printed labels — extracted, encapsulated in 100% vegan shells, and sealed at origin in India. Request your batch COA directly by email.*",
    angleProofStrip: [
      "Exact mg listed on every bottle",
      "Crafted & sealed at origin in India",
      "Batch COA by email (hello@gopureprana.com)",
    ],
    defaultBox: "trio",
    defaultFreq: "sub",
    ctaVerb: "Start",
    priorityFaqIndex: 5,
  },
  {
    slug: "glow-duo",
    ritual: "glow",
    ritualSlug: "daily-glow-ritual",
    hookId: "G03",
    campaign: "pp_glow60_s1_d7",
    seoTitle: "2-Bottle Essentials Duo Starter — $49 | Pure Prana",
    seoDescription:
      "Start simple with our 2-Bottle Essentials Duo: Hormonal Balance + Glutathione & Vegan Collagen Builder. $49 ($0.41/cap). Free US shipping.",
    eyebrow: "Easy Starter Stack · 2 Bottles",
    headline: "Start With Our 2-Bottle Essentials Duo — $49.",
    subhead:
      "New to Pure Prana? Begin with the core pair — Hormonal Balance (Shatavari 300 mg + Ashwagandha 150 mg) and Glutathione & Vegan Collagen Builder — at $0.41/cap with free US shipping.*",
    angleProofStrip: [
      "2 core bottles · 120 vegan caps",
      "$49 Sub ($0.41/cap) · Save $10.90",
      "150 mg Ashwagandha · Free US shipping",
    ],
    defaultBox: "duo",
    defaultFreq: "sub",
    ctaVerb: "Try",
    priorityFaqIndex: 1,
  },

  // ===========================================================================
  // Campaign 2 — Vegan Beauty & Daily Defense (pp_plant60_s1_d7)
  // STRICT GUARDRAIL: ZERO hormone words anywhere!
  // ===========================================================================
  {
    slug: "plant-capsules",
    ritual: "plant",
    ritualSlug: "plant-glow-ritual",
    hookId: "P01",
    campaign: "pp_plant60_s1_d7",
    seoTitle: "Zero Animal Collagen. Zero Powders. | Pure Prana",
    seoDescription:
      "100% vegan plant-based capsules crafted in India: L-Glutathione, plant collagen builder, Bacopa, and Elderberry & Giloy. From $0.36/cap ($65).",
    eyebrow: "100% Plant-Based Stack · Zero Gelatin",
    headline: "Zero Animal Collagen. Zero Scoops or Gummies.",
    subhead:
      "Skip bovine scoops, fishy powders, and sugary gummies. Get L-Glutathione & Vegan Collagen Builder, Bacopa calm focus, and 9-botanical Elderberry & Giloy in clean plant capsules.*",
    angleProofStrip: [
      "Zero bovine, marine, or gelatin",
      "$0.36/cap · Save $19.85 vs. Amazon",
      "0 g sugar · Crafted in India",
    ],
    defaultBox: "trio",
    defaultFreq: "sub",
    ctaVerb: "Start",
    priorityFaqIndex: 0,
  },
  {
    slug: "plant-label",
    ritual: "plant",
    ritualSlug: "plant-glow-ritual",
    hookId: "P02",
    campaign: "pp_plant60_s1_d7",
    seoTitle: "500 mg Glutathione + 6-Plant Builder | Pure Prana",
    seoDescription:
      "Plainly dosed plant-based beauty & defense stack: 500 mg reduced L-Glutathione, 500 mg 6-plant builder blend, Bacopa, and 9-botanical Elderberry & Giloy.",
    eyebrow: "Measured Dosing · 100% Vegan Capsules",
    headline: "500 mg Glutathione + 6-Plant Builder. Plainly Labeled.",
    subhead:
      "Pea, brown rice, amla, bamboo, guava, and moringa extracts paired with Biotin 2,500 mcg, Bacopa, and 9-botanical Elderberry & Giloy — every milligram printed straight from the label.*",
    angleProofStrip: [
      "500 mg L-Glutathione + 500 mg builder",
      "9-botanical Elderberry & Giloy",
      "Zero proprietary blends · $0.36/cap",
    ],
    defaultBox: "trio",
    defaultFreq: "sub",
    ctaVerb: "Start",
    priorityFaqIndex: 3,
  },
  {
    slug: "plant-duo",
    ritual: "plant",
    ritualSlug: "plant-glow-ritual",
    hookId: "P03",
    campaign: "pp_plant60_s1_d7",
    seoTitle: "2-Bottle Plant Essentials Starter — $45 | Pure Prana",
    seoDescription:
      "Begin with two 100% vegan formulas: Glutathione & Vegan Collagen Builder + 9-botanical Elderberry & Giloy. $45 ($0.38/cap). Free US shipping.",
    eyebrow: "Plant-Based Starter · 2 Bottles",
    headline: "Start Simple: 2-Bottle Plant Essentials Duo — $45.",
    subhead:
      "Pair Glutathione & Vegan Collagen Builder with 9-botanical Elderberry & Giloy for everyday skin, hair, nails, and seasonal wellness support — zero animal ingredients, free US shipping.*",
    angleProofStrip: [
      "2 plant bottles · 120 vegan caps",
      "$45 Sub ($0.38/cap) · Save $9.90",
      "Zero animal collagen · Free shipping",
    ],
    defaultBox: "duo",
    defaultFreq: "sub",
    ctaVerb: "Try",
    priorityFaqIndex: 1,
  },

  // ===========================================================================
  // Campaign 3 — Calm Focus & Daily Longevity (pp_longevity60_s1_d7 · 35–65)
  // STRICT GUARDRAIL: Gender-neutral; ZERO hormone, BP, heart-disease, cold/flu/COVID words!
  // ===========================================================================
  {
    slug: "longevity-focus",
    ritual: "longevity",
    ritualSlug: "daily-longevity-ritual",
    hookId: "L01",
    campaign: "pp_longevity60_s1_d7",
    seoTitle: "Calm Daily Focus Without Caffeine | Pure Prana",
    seoDescription:
      "Stimulant-free vegan capsule stack crafted in India for adults 35–65: Bacopa, Arjuna & Hawthorn (8 extracts), and Elderberry & Giloy (9 botanicals). $0.34/cap.",
    eyebrow: "Caffeine-Free Daily Stack · Adults 35–65",
    headline: "Calm Daily Focus Without Caffeine or Jitters.",
    subhead:
      "Three classic plant-based pillars synchronized for a true 60-day supply: Bacopa & Ashwagandha, 8-botanical Arjuna & Hawthorn, and 9-botanical Elderberry & Giloy — $0.34/cap direct.*",
    angleProofStrip: [
      "0 mg caffeine · 0 g sugar",
      "True 60-day supply (all 3: 1 cap/day)",
      "Lowest price: $0.34/cap ($62 Trio)",
    ],
    defaultBox: "trio",
    defaultFreq: "sub",
    ctaVerb: "Start",
    priorityFaqIndex: 1,
  },
  {
    slug: "longevity-origin",
    ritual: "longevity",
    ritualSlug: "daily-longevity-ritual",
    hookId: "L02",
    campaign: "pp_longevity60_s1_d7",
    seoTitle: "Native Botanicals Crafted in India | Pure Prana",
    seoDescription:
      "Bacopa, Arjuna, Ashwagandha, Giloy & Amla — extracted, encapsulated in vegan shells, and sealed at origin in India. Direct Trio $62 ($0.34/cap).",
    eyebrow: "Crafted in India · Sealed at Origin",
    headline: "Native Botanicals, Crafted & Sealed in India.",
    subhead:
      "Instead of bulk mystery powders, every extract in our 3-bottle daily stack is formulated and sealed at origin in India — 22 plainly measured plant rows, batch COA by email.*",
    angleProofStrip: [
      "Finished & sealed at origin in India",
      "No CoQ10 or omega-3 filler claims",
      "$0.34/cap · Free 3–5d US shipping",
    ],
    defaultBox: "trio",
    defaultFreq: "sub",
    ctaVerb: "Start",
    priorityFaqIndex: 2,
  },
  {
    slug: "longevity-duo",
    ritual: "longevity",
    ritualSlug: "daily-longevity-ritual",
    hookId: "L03",
    campaign: "pp_longevity60_s1_d7",
    seoTitle: "2-Bottle Focus & Vitality Starter — $45 | Pure Prana",
    seoDescription:
      "Two classic 60-day vegan bottles: Bacopa (Brahmi) & Ashwagandha + 8-botanical Arjuna & Hawthorn. $45 ($0.38/cap). Free US shipping.",
    eyebrow: "Everyday Starter Stack · 2 Bottles",
    headline: "2-Bottle Focus & Vitality Starter — $45.",
    subhead:
      "Start with our core 60-day pair for adults 35–65: stimulant-free Bacopa & Ashwagandha (250 mg each) plus 8-botanical Arjuna & Hawthorn (400 mg Arjuna bark) — free US shipping.*",
    angleProofStrip: [
      "2 classic bottles · 120 vegan caps",
      "$45 Sub ($0.38/cap) · Save $9.90",
      "Both last 60 days at 1 cap/day",
    ],
    defaultBox: "duo",
    defaultFreq: "sub",
    ctaVerb: "Try",
    priorityFaqIndex: 0,
  },
];

export function getCampaignVariant(slug: string): CampaignVariant {
  const found = CAMPAIGN_LANDING_VARIANTS.find((v) => v.slug === slug);
  if (!found) {
    throw new Error(`Unknown campaign variant: ${slug}`);
  }
  return found;
}
