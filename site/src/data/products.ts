// Product facts for gopureprana.com.
//
// SOURCE OF TRUTH: every ingredient, amount, serving size and direction below
// is copied from the label-checked `proposed_value` column of
// AmazonCEO/ops/approvals/2026-10-27-listing-compliance/changes.csv
// (labels re-checked 2026-10-26, CEO-accepted 2026-10-27) and retail prices
// match reference/products.csv. Do not add an ingredient, an amount or a claim
// that is not on the label.
//
// Claim rules (FDA DSHEA, 21 CFR 101.93):
// - structure/function language only, never "treat", "cure", "prevent",
//   "relieve" or a disease name;
// - every claim string ends with "*", which points to the FDA disclaimer
//   printed on the page;
// - no "Made in USA" (all products are made in India), no "organic",
//   no unverified "GMP-certified" or "third-party tested" claims, no fake
//   ratings or customer counts.
//
// Boswellia & Turmeric (B0G3KJRZKL) is intentionally HELD from live PDP
// creation until its "Hadjob" typo and README label checks clear.
// Green Tea & Garcinia (B0G3KKQ53V) is deactivated on Amazon and removed.

export interface Ingredient {
  name: string;
  /** Amount per serving, exactly as on the Supplement Facts panel. */
  amount: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface GalleryImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
}

export interface Product {
  slug: string;
  /** Name as printed on the bottle / Amazon brand name. */
  name: string;
  /** Page H1: product name plus the herb names people search for. */
  h1: string;
  /** <title> without the brand suffix. Keep it under ~48 characters. */
  seoTitle: string;
  /** Meta description, 120-155 characters, no disease words. */
  seoDescription: string;
  tagline: string;
  description: string;
  /** Retail price on Amazon US (reference/products.csv). */
  price: number;
  /** Transparent cost per capsule. */
  costPerCapsule: string;
  /** Primary bottle WebP path under /images/products/<slug>/. */
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  /** Optional Supplement Facts graphic (only when 100% consistent with label truth). */
  suppFactsImage?: string;
  /** Clean secondary gallery images for the PDP carousel. */
  gallery: GalleryImage[];
  /** Optional honest label verification note shown on the PDP. */
  lotNote?: string;
  /** Short focus summary for comparison tables. */
  bestFor: string;
  /** Suggested companion product slug for regimen pairing. */
  pairWithSlug: string;
  /** True for SKUs included in our direct Ritual Boxes (/daily-glow-ritual). */
  inRitualBundle?: boolean;
  /** Lot-tracking & COA request note shown on /labs/ and PDP quality card. */
  lotLabel: string;
  coaNote: string;
  /** Structure/function claims (each ends with "*") and plain facts. */
  benefits: string[];
  servingSize: string;
  capsulesPerServing: number;
  servingsPerContainer: number;
  capsules: number;
  ingredients: Ingredient[];
  otherIngredients: string;
  directions: string;
  warnings: string;
  /** Short list of headline herbs for cards and llms.txt. */
  keyHerbs: string[];
  faq: FaqItem[];
  amazonAsin: string;
  category: string;
}

/** Plain, untagged Amazon detail-page URL (use amazonLink() for site links). */
export function amazonDpUrl(asin: string): string {
  return `https://www.amazon.com/dp/${asin}`;
}

export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

const STANDARD_WARNING =
  "Ask your doctor before use if you are pregnant, nursing, taking medication or have a medical condition. Keep out of reach of children. Store in a cool, dry place.";

export const products: Product[] = [
  {
    slug: "hormone-balance",
    name: "Hormonal Balance",
    h1: "Hormonal Balance: Shatavari Capsules for Women",
    seoTitle: "Shatavari Capsules for Women: Hormonal Balance",
    seoDescription:
      "Shatavari 300 mg and ashwagandha 150 mg in one veggie capsule a day for women's wellness. 60 vegan capsules. Made in India, sold on Amazon US.",
    tagline: "Shatavari & Ashwagandha for women's wellness*",
    // Scoped strictly to FBA lot R25640 label truth (reference/products.csv):
    // claim only Shatavari 300 mg and Ashwagandha 150 mg until verified
    // otherwise against a newer physical/signed label.
    description:
      "Pure Prana Hormonal Balance pairs shatavari (300 mg) and ashwagandha (150 mg), two concentrated plant-based botanicals for women's wellness, to support monthly cycle comfort, balance and stress resilience.* One vegetable capsule a day.",
    price: 29.95,
    costPerCapsule: "$0.50 / capsule",
    image: "/images/products/hormone-balance/main.webp",
    imageAlt: "Pure Prana Hormonal Balance bottle — 60 vegan capsules",
    imageWidth: 900,
    imageHeight: 900,
    gallery: [
      {
        src: "/images/products/hormone-balance/gallery-1.webp",
        alt: "Hormonal Balance: 1 capsule daily, 60 servings, 60-day supply",
        width: 900,
        height: 900,
        caption: "1 vegan capsule daily for a full 60-day supply.",
      },
    ],
    lotNote:
      "Current FBA lot R25640 note: we list only Shatavari 300 mg and Ashwagandha 150 mg here while confirming the updated physical bottle label. Legacy bottle artwork shows additional herbs.",
    bestFor: "Cycle balance & calm stress response*",
    pairWithSlug: "skin-hair-nails",
    inRitualBundle: true,
    lotLabel: "Lot R25640 · Lot-tracked",
    coaNote: "Batch COAs available on request — hello@gopureprana.com",
    benefits: [
      "Supports monthly cycle comfort and balance*",
      "Supports stress resilience*",
      "Ashwagandha and shatavari to support a calmer, more settled mood through the monthly cycle*",
      "Shatavari 300 mg and ashwagandha 150 mg per capsule",
      "One veggie capsule a day; use continuously for 31 days for best results",
    ],
    servingSize: "1 capsule",
    capsulesPerServing: 1,
    servingsPerContainer: 60,
    capsules: 60,
    ingredients: [
      { name: "Shatavari (Asparagus racemosus) 10:1 extract", amount: "300 mg" },
      { name: "Ashwagandha (Withania somnifera) 20:1 extract", amount: "150 mg" },
    ],
    otherIngredients:
      "Vegetable capsule, rice flour, microcrystalline cellulose, magnesium stearate (vegetable grade), silicon dioxide.",
    directions:
      "Take 1 capsule daily or as directed by a healthcare professional. For best results, use continuously for 31 days.",
    warnings:
      "Pregnant or nursing women and anyone taking medication should consult a doctor before use. Keep out of reach of children. Store in a cool, dry place.",
    keyHerbs: ["Shatavari", "Ashwagandha"],
    faq: [
      {
        q: "What is in Pure Prana Hormonal Balance?",
        a: "Per serving (1 capsule) for current FBA lot R25640: shatavari (Asparagus racemosus) 10:1 extract 300 mg and ashwagandha (Withania somnifera) 20:1 extract 150 mg. Other ingredients: vegetable capsule, rice flour, microcrystalline cellulose, vegetable-grade magnesium stearate and silicon dioxide.",
      },
      {
        q: "How do I take shatavari capsules?",
        a: "Take 1 capsule daily, or as directed by a healthcare professional. The label suggests using it continuously for 31 days for best results. A bottle holds 60 capsules, so it lasts 60 days at one capsule a day.",
      },
      {
        q: "Does Hormonal Balance contain chasteberry, maca or black cohosh?",
        a: "No. For current FBA lot R25640, the verified claims on this page cover only shatavari and ashwagandha.",
      },
      {
        q: "Is it vegan?",
        a: "Yes. It comes in a vegetable capsule, and every other ingredient on the label is plant- or mineral-based.",
      },
      {
        q: "Where is Hormonal Balance made and where can I buy it?",
        a: "It is made in India and sold in the United States on Amazon by Himalayan Farms LLC (DBA Pure Prana), and also included in both our Essentials Duo and Complete 3-Bottle Ritual Box.",
      },
    ],
    amazonAsin: "B0DZ23LJGJ",
    category: "Women's Wellness",
  },
  {
    slug: "skin-hair-nails",
    name: "Glutathione & Vegan Collagen Builder",
    h1: "Glutathione & Vegan Collagen Builder with Biotin",
    seoTitle: "Glutathione & Vegan Collagen Builder, Biotin",
    seoDescription:
      "L-glutathione 500 mg with a plant-based collagen builder, biotin, gotu kola, hyaluronic acid and vitamin C. 60 vegan capsules, 30 servings. Made in India.",
    tagline: "For healthy skin, hair and nails*",
    description:
      "Pure Prana Glutathione and Vegan Collagen Builder pairs L-glutathione with the plant-based Prana Collagen Builder blend (pea protein isolate, brown rice protein, amla fruit, bamboo shoot, guava leaf and moringa leaf extracts), plus biotin, gotu kola, hyaluronic acid and vitamin C, to support healthy skin, hair and nails.* A vegan collagen builder is not animal collagen: there is no bovine, marine or fish-sourced collagen in the bottle.",
    price: 29.95,
    costPerCapsule: "$0.50 / capsule",
    image: "/images/products/skin-hair-nails/main.webp",
    imageAlt: "Pure Prana Glutathione & Vegan Collagen Builder bottle — 60 vegan capsules",
    imageWidth: 900,
    imageHeight: 900,
    suppFactsImage: "/images/products/skin-hair-nails/supp-facts.webp",
    gallery: [
      {
        src: "/images/products/skin-hair-nails/gallery-1.webp",
        alt: "Six key actives per 2-capsule serving: Glutathione 500 mg, Collagen Builder 500 mg, Vitamin C 180 mg, Centella 200 mg, Hyaluronic Acid 120 mg, Biotin 2,500 mcg",
        width: 900,
        height: 900,
        caption: "Six measured actives per 2-capsule serving.",
      },
      {
        src: "/images/products/skin-hair-nails/gallery-2.webp",
        alt: "A plant-based collagen builder, not animal collagen: pea protein, brown rice protein, amla, bamboo shoot, guava leaf, moringa leaf",
        width: 900,
        height: 900,
        caption: "Plant-based collagen builder blend — zero bovine or marine collagen.",
      },
      {
        src: "/images/products/skin-hair-nails/supp-facts.webp",
        alt: "Supplement Facts panel for Glutathione & Vegan Collagen Builder showing 2 capsules per serving and 30 servings",
        width: 1000,
        height: 1000,
        caption: "Supplement Facts for v2 lot PPGC60-01 (30 full servings per bottle).",
      },
    ],
    lotNote:
      "Current formula is v2 (lot PPGC60-01, 2 capsules/serving, 30 servings). Always verify the Supplement Facts panel on your bottle.",
    bestFor: "Skin hydration, hair & nails*",
    pairWithSlug: "hormone-balance",
    inRitualBundle: true,
    lotLabel: "v2 Lot PPGC60-01 · Lot-tracked",
    coaNote: "Batch COAs available on request — hello@gopureprana.com",
    benefits: [
      "Supports healthy skin, hair and nails*",
      "L-glutathione and a plant-based collagen builder in one bottle",
      "No animal collagen: no bovine, marine or fish-sourced collagen and no fishy taste",
      "With biotin 2,500 mcg, gotu kola, hyaluronic acid and vitamin C",
      "Small veggie capsules: no powder, no scoop, nothing to mix",
    ],
    servingSize: "2 capsules",
    capsulesPerServing: 2,
    servingsPerContainer: 30,
    capsules: 60,
    ingredients: [
      { name: "Vitamin C (as ascorbic acid)", amount: "180 mg" },
      { name: "Biotin", amount: "2,500 mcg" },
      { name: "L-Glutathione (reduced)", amount: "500 mg" },
      {
        name: "Prana Collagen Builder blend (pea protein isolate, brown rice protein, amla fruit extract, bamboo shoot extract, guava leaf extract, moringa leaf extract)",
        amount: "500 mg",
      },
      { name: "Centella asiatica extract (gotu kola)", amount: "200 mg" },
      { name: "Hyaluronic acid (as sodium hyaluronate)", amount: "120 mg" },
    ],
    otherIngredients: "Vegetable capsule (hypromellose).",
    directions:
      "Take 1-2 capsules daily after a meal or as directed by a healthcare professional.",
    warnings: STANDARD_WARNING,
    keyHerbs: ["L-Glutathione", "Vegan Collagen Builder", "Biotin", "Gotu Kola", "Hyaluronic Acid", "Vitamin C"],
    faq: [
      {
        q: "What is in Pure Prana Glutathione & Vegan Collagen Builder?",
        a: "Per 2-capsule serving: vitamin C 180 mg, biotin 2,500 mcg, L-glutathione (reduced) 500 mg, Prana Collagen Builder blend 500 mg (pea protein isolate, brown rice protein, amla fruit, bamboo shoot, guava leaf and moringa leaf extracts), centella asiatica (gotu kola) extract 200 mg and hyaluronic acid 120 mg.",
      },
      {
        q: "Is the collagen builder real collagen?",
        a: "It is a plant-based collagen builder blend, not animal collagen. There is no bovine, marine or fish-sourced collagen in the bottle, and the capsule is vegetable (hypromellose).",
      },
      {
        q: "How many capsules do I take, and how long does a bottle last?",
        a: "A serving is 2 capsules. The label says to take 1-2 capsules daily after a meal, or as directed by a healthcare professional. A bottle holds 60 capsules, which is 30 full servings.",
      },
      {
        q: "Does it contain biotin and gotu kola?",
        a: "Yes. Each 2-capsule serving has biotin 2,500 mcg and centella asiatica (gotu kola) extract 200 mg.",
      },
      {
        q: "Where is it made and where can I buy it?",
        a: "It is made in India and sold in the United States on Amazon by Himalayan Farms LLC (DBA Pure Prana), and also included in both our Essentials Duo and Complete 3-Bottle Ritual Box.",
      },
    ],
    amazonAsin: "B0G3KDYKY4",
    category: "Skin, Hair & Nails",
  },
  {
    slug: "power-blend",
    name: "Power Blend",
    h1: "Power Blend: Safed Musli, Shilajit, Gokshura & Ashwagandha",
    seoTitle: "Safed Musli, Shilajit & Ashwagandha Capsules",
    seoDescription:
      "Pure Prana Power Blend: shilajit, ashwagandha, gokshura, kaunch beej and safed musli extracts in one veggie capsule a day. No caffeine. Made in India.",
    tagline: "Daily energy and stress support*",
    description:
      "Pure Prana Power Blend brings five concentrated plant extracts into one daily veggie capsule: shilajit, ashwagandha, gokshura (Tribulus terrestris), kaunch beej (Mucuna pruriens) and safed musli. Each is an extract. Made for adult men who want plant-based support for daily energy and a healthy stress response.* No caffeine, no stimulant and no resin to scoop.",
    price: 29.95,
    costPerCapsule: "$0.50 / capsule",
    image: "/images/products/power-blend/main.webp",
    imageAlt: "Pure Prana Power Blend bottle — 60 veggie capsules with shilajit, ashwagandha, gokshura, mucuna pruriens and safed musli",
    imageWidth: 800,
    imageHeight: 800,
    gallery: [
      {
        src: "/images/products/power-blend/gallery-1.webp",
        alt: "One capsule with five plant-based ingredients: Shilajit, Ashwagandha, Gokshura, Kaunch Beej, and Safed Musli",
        width: 800,
        height: 800,
        caption: "Five pre-measured extracts — no sticky resin to scoop.",
      },
      {
        src: "/images/products/power-blend/gallery-2.webp",
        alt: "One capsule every day with water, 60 capsules for a 2-month supply",
        width: 800,
        height: 800,
        caption: "One veggie capsule a day, 60-day supply.",
      },
    ],
    bestFor: "Stimulant-free daily energy*",
    pairWithSlug: "brain-supplement",
    lotLabel: "Lot-tracked · Made in India",
    coaNote: "Batch COAs available on request — hello@gopureprana.com",
    benefits: [
      "Supports normal daily energy*",
      "Supports a healthy response to everyday stress*",
      "Ashwagandha, a well-known adaptogen, helps support a healthy stress response and focus*",
      "No caffeine and no stimulants, so no jitters and no crash",
      "One veggie capsule a day: no sticky resin to measure and no powder to mix",
    ],
    servingSize: "1 capsule",
    capsulesPerServing: 1,
    servingsPerContainer: 60,
    capsules: 60,
    ingredients: [
      { name: "Shilajit (Asphaltum punjabianum) 20:1 extract", amount: "300 mg" },
      { name: "Ashwagandha (Withania somnifera) 20:1 extract", amount: "150 mg" },
      { name: "Gokshura (Tribulus terrestris) 10:1 extract", amount: "150 mg" },
      { name: "Kaunch Beej (Mucuna pruriens) 10:1 extract", amount: "100 mg" },
      { name: "Safed Musli (Chlorophytum borivilianum) 10:1 extract", amount: "100 mg" },
    ],
    otherIngredients: "HPMC capsule (veggie capsule).",
    directions:
      "Take 1 capsule a day with water (serving size: 1 capsule). Do not exceed the daily limit.",
    warnings:
      "Do not use if the seal is broken or missing. Pregnant or lactating women or anyone with a medical condition should consult a physician before use. Do not exceed the daily limit. Not suitable for infants and children. Keep out of reach of children. Store below 25°C in a cool, dry place.",
    keyHerbs: ["Safed Musli", "Shilajit", "Gokshura", "Ashwagandha", "Kaunch Beej"],
    faq: [
      {
        q: "What is in Pure Prana Power Blend?",
        a: "Each capsule contains shilajit 20:1 extract 300 mg, ashwagandha 20:1 extract 150 mg, gokshura (Tribulus terrestris) 10:1 extract 150 mg, kaunch beej (Mucuna pruriens) 10:1 extract 100 mg and safed musli 10:1 extract 100 mg, in an HPMC veggie capsule.",
      },
      {
        q: "How do I take Power Blend?",
        a: "Take 1 capsule a day with water, at any time of day. Do not exceed the daily limit. A bottle holds 60 capsules, which is 60 servings.",
      },
      {
        q: "Does Power Blend contain caffeine?",
        a: "No. It contains no caffeine and no stimulants.",
      },
      {
        q: "Is the shilajit a resin or a powder?",
        a: "Neither: it is a shilajit 20:1 extract inside a veggie capsule, so there is no sticky resin to measure and no powder to mix.",
      },
      {
        q: "Where is Power Blend made and where can I buy it?",
        a: "It is made in India and sold in the United States on Amazon by Himalayan Farms LLC (DBA Pure Prana).",
      },
    ],
    amazonAsin: "B0CWS4NCCF",
    category: "Men's Daily Energy",
  },
  {
    slug: "brain-supplement",
    name: "Bacopa (Brahmi) & Ashwagandha",
    h1: "Bacopa Monnieri (Brahmi) Capsules with Ashwagandha",
    seoTitle: "Bacopa Monnieri (Brahmi) Capsules",
    seoDescription:
      "Brahmi (Bacopa monnieri) 250 mg with shankhpushpi, jatamansi and ashwagandha in one vegan capsule a day, a stimulant-free plant-based blend. Made in India.",
    tagline: "Memory, focus and mental clarity support*",
    description:
      "Bacopa monnieri is brahmi: two names for the same botanical. Pure Prana pairs brahmi with ashwagandha, shankhpushpi and jatamansi, plus black pepper extract, in one vegan capsule a day. It is a plant-based blend used to support memory, focus and everyday mental clarity,* with no caffeine and no crash.",
    price: 29.95,
    costPerCapsule: "$0.50 / capsule",
    image: "/images/products/brain-supplement/main.webp",
    imageAlt: "Pure Prana Bacopa (Brahmi) & Ashwagandha bottle — 60 vegan capsules",
    imageWidth: 900,
    imageHeight: 900,
    suppFactsImage: "/images/products/brain-supplement/supp-facts.webp",
    gallery: [
      {
        src: "/images/products/brain-supplement/gallery-1.webp",
        alt: "Four herbs at 250 mg each: Brahmi, Shankhpushpi, Jatamansi, Ashwagandha, plus black pepper 10 mg",
        width: 900,
        height: 900,
        caption: "Four traditional herbs at 250 mg each, plus 10 mg black pepper.",
      },
      {
        src: "/images/products/brain-supplement/gallery-2.webp",
        alt: "Pure Prana Bacopa supports memory and focus — stimulant-free plant-based blend",
        width: 900,
        height: 900,
        caption: "Stimulant-free calm focus support.*",
      },
      {
        src: "/images/products/brain-supplement/supp-facts.webp",
        alt: "Supplement Facts panel for Bacopa (Brahmi) & Ashwagandha showing 1 capsule serving and 60 servings",
        width: 1000,
        height: 1000,
        caption: "Full Supplement Facts straight from the label.",
      },
    ],
    bestFor: "Calm focus & memory*",
    pairWithSlug: "power-blend",
    inRitualBundle: true,
    lotLabel: "Lot-tracked · Made in India",
    coaNote: "Batch COAs available on request — hello@gopureprana.com",
    benefits: [
      "Supports memory, focus and everyday mental clarity*",
      "Ashwagandha and bacopa, traditionally used together to support calm, steady focus through busy workdays and study sessions*",
      "Stimulant-free: no caffeine and no crash",
      "Four concentrated botanical extracts plus black pepper extract, each listed with its amount",
      "One vegan capsule a day, a 2-month supply per bottle",
    ],
    servingSize: "1 capsule",
    capsulesPerServing: 1,
    servingsPerContainer: 60,
    capsules: 60,
    ingredients: [
      { name: "Brahmi (Bacopa monnieri) leaf 20:1 extract", amount: "250 mg" },
      { name: "Shankhpushpi (Convolvulus prostratus) leaf and flower 20:1 extract", amount: "250 mg" },
      { name: "Jatamansi (Nardostachys jatamansi) root 20:1 extract", amount: "250 mg" },
      { name: "Ashwagandha (Withania somnifera) leaf and flower 10:1 extract", amount: "250 mg" },
      { name: "Black pepper seed 10:1 extract", amount: "10 mg" },
    ],
    otherIngredients: "Cellulose (vegetable capsule).",
    directions: "Take 1 capsule daily or as directed by a healthcare professional.",
    warnings: STANDARD_WARNING,
    keyHerbs: ["Brahmi (Bacopa)", "Shankhpushpi", "Jatamansi", "Ashwagandha"],
    faq: [
      {
        q: "Is Bacopa monnieri the same as brahmi?",
        a: "Yes. Bacopa monnieri is the botanical name of the traditional Indian herb called brahmi. Pure Prana uses a brahmi (Bacopa monnieri) leaf 20:1 extract, 250 mg per capsule.",
      },
      {
        q: "What is in the Pure Prana brahmi formula?",
        a: "Each capsule contains brahmi (Bacopa monnieri) 20:1 extract 250 mg, shankhpushpi 20:1 extract 250 mg, jatamansi 20:1 extract 250 mg, ashwagandha 10:1 extract 250 mg and black pepper 10:1 extract 10 mg, in a cellulose (vegetable) capsule.",
      },
      {
        q: "Does it contain gotu kola?",
        a: "No. Gotu kola is not in this formula. The only herbs are brahmi, shankhpushpi, jatamansi, ashwagandha and black pepper.",
      },
      {
        q: "How do I take it and how long does a bottle last?",
        a: "Take 1 capsule daily, or as directed by a healthcare professional. A bottle holds 60 capsules, a 2-month supply.",
      },
      {
        q: "Does it contain caffeine?",
        a: "No. It is a stimulant-free blend with no caffeine.",
      },
    ],
    amazonAsin: "B0G3P9BXHK",
    category: "Focus & Memory",
  },
  {
    slug: "heart-health",
    name: "Arjuna & Hawthorn",
    h1: "Arjuna & Hawthorn with Beet Root, Grape Seed & Olive Leaf",
    seoTitle: "Arjuna & Hawthorn Capsules, Arjuna Bark 400 mg",
    seoDescription:
      "Arjuna bark 20:1 extract 400 mg with hawthorn, beet root, grape seed, olive leaf, garlic and ginger in one vegan capsule a day. Made in India.",
    tagline: "8-ingredient plant-based heart formula*",
    description:
      "Pure Prana Arjuna & Hawthorn brings arjuna bark together with hawthorn, beet root, grape seed, olive leaf, garlic, ginger and black pepper extracts in one vegan capsule a day, to support heart health* as part of a healthy lifestyle. Designed for men and women.",
    price: 24.95,
    costPerCapsule: "$0.42 / capsule",
    image: "/images/products/heart-health/main.webp",
    imageAlt: "Pure Prana Arjuna & Hawthorn bottle — 60 vegan capsules",
    imageWidth: 900,
    imageHeight: 900,
    suppFactsImage: "/images/products/heart-health/supp-facts.webp",
    gallery: [
      {
        src: "/images/products/heart-health/gallery-1.webp",
        alt: "8 botanical extracts in one capsule: Arjuna 400 mg, Beet root 150 mg, Grape seed 150 mg, Olive leaf 100 mg, Hawthorn 100 mg, Garlic 50 mg, Ginger 50 mg, Black pepper 10 mg",
        width: 900,
        height: 900,
        caption: "Visual breakdown of all 8 botanical extracts per capsule.",
      },
      {
        src: "/images/products/heart-health/gallery-2.webp",
        alt: "A plant-based botanical blend: Arjuna stem bark with hawthorn leaves and flowers",
        width: 900,
        height: 900,
        caption: "Arjuna bark paired with hawthorn leaves and flowers.",
      },
      {
        src: "/images/products/heart-health/supp-facts.webp",
        alt: "Supplement Facts panel for Arjuna & Hawthorn showing 8 ingredients and 60 servings",
        width: 1000,
        height: 1000,
        caption: "Full Supplement Facts straight from the label.",
      },
    ],
    bestFor: "Heart & vascular support*",
    pairWithSlug: "immunity-booster",
    lotLabel: "Lot-tracked · Made in India",
    coaNote: "Batch COAs available on request — hello@gopureprana.com",
    benefits: [
      "Supports heart health*",
      "Supports normal vascular function as part of a healthy lifestyle*",
      "Hawthorn, beet root and grape seed extracts included to complement normal vascular function*",
      "Arjuna stem bark 20:1 extract, 400 mg per capsule",
      "Eight ingredients in one vegan capsule a day, for men and women",
    ],
    servingSize: "1 capsule",
    capsulesPerServing: 1,
    servingsPerContainer: 60,
    capsules: 60,
    ingredients: [
      { name: "Arjuna stem bark 20:1 extract", amount: "400 mg" },
      { name: "Beet root (Beta vulgaris) 20:1 extract", amount: "150 mg" },
      { name: "Grape seed (Vitis vinifera) 20:1 extract", amount: "150 mg" },
      { name: "Olive leaf (Olea europaea) 20:1 extract", amount: "100 mg" },
      { name: "Hawthorn (Crataegus) leaves and flowers 10:1 extract", amount: "100 mg" },
      { name: "Garlic (Allium sativum) 20:1 extract", amount: "50 mg" },
      { name: "Ginger root 10:1 extract", amount: "50 mg" },
      { name: "Black pepper seed 10:1 extract", amount: "10 mg" },
    ],
    otherIngredients: "Cellulose (vegetable capsule).",
    directions: "Take 1 capsule daily or as directed by a healthcare professional.",
    warnings: STANDARD_WARNING,
    keyHerbs: ["Arjuna", "Hawthorn", "Beet Root", "Grape Seed", "Olive Leaf", "Garlic"],
    faq: [
      {
        q: "What is in Pure Prana Arjuna & Hawthorn?",
        a: "Each capsule contains arjuna stem bark 20:1 extract 400 mg, beet root 20:1 extract 150 mg, grape seed 20:1 extract 150 mg, olive leaf 20:1 extract 100 mg, hawthorn leaves and flowers 10:1 extract 100 mg, garlic 20:1 extract 50 mg, ginger 10:1 extract 50 mg and black pepper 10:1 extract 10 mg.",
      },
      {
        q: "Does it contain CoQ10 or omega-3?",
        a: "No. Neither CoQ10 nor omega-3 is in this formula. The eight ingredients are arjuna, beet root, grape seed, olive leaf, hawthorn, garlic, ginger and black pepper.",
      },
      {
        q: "How do I take it?",
        a: "Take 1 capsule daily, or as directed by a healthcare professional. A bottle holds 60 capsules, a 60-day supply. If you take any medication, check with your doctor first.",
      },
      {
        q: "Which part of the hawthorn plant is used?",
        a: "The leaves and flowers, as a 10:1 extract, 100 mg per capsule.",
      },
      {
        q: "Where is it made and where can I buy it?",
        a: "It is made in India and sold in the United States on Amazon by Himalayan Farms LLC (DBA Pure Prana).",
      },
    ],
    amazonAsin: "B0G3KFMQ42",
    category: "Heart Health",
  },
  {
    slug: "immunity-booster",
    name: "Elderberry & Giloy",
    h1: "Elderberry & Giloy Immune Support with Tulsi & Turmeric",
    seoTitle: "Elderberry & Giloy Capsules with Tulsi & Turmeric",
    seoDescription:
      "Elderberry, giloy, tulsi, neem, ashwagandha, turmeric, ginger, cinnamon and black pepper: 9 botanicals in one vegan capsule a day. Made in India.",
    tagline: "9 botanicals for everyday immune support*",
    description:
      "Pure Prana Elderberry & Giloy brings together nine botanicals, black elderberry, giloy (guduchi), tulsi, neem, ashwagandha, turmeric, ginger, cinnamon and black pepper, in one daily vegan capsule to support normal immune function* and everyday wellness. No powder to mix and nothing to brew.",
    price: 24.95,
    costPerCapsule: "$0.42 / capsule",
    image: "/images/products/immunity-booster/main.webp",
    imageAlt: "Pure Prana Elderberry & Giloy bottle — 60 vegan capsules with 9 botanicals",
    imageWidth: 800,
    imageHeight: 800,
    suppFactsImage: "/images/products/immunity-booster/supp-facts.webp",
    gallery: [
      {
        src: "/images/products/immunity-booster/gallery-1.webp",
        alt: "Daily wellness support: seasonal wellness, herbal balance, antioxidant-rich botanical blend",
        width: 800,
        height: 800,
        caption: "9 botanicals for daily wellness and immune support.*",
      },
      {
        src: "/images/products/immunity-booster/supp-facts.webp",
        alt: "Supplement Facts panel for Giloy & Elderberry listing all 9 botanicals and 60 servings",
        width: 1000,
        height: 1000,
        caption: "All 9 botanical extracts listed on the Supplement Facts panel.",
      },
    ],
    lotNote:
      "Formula contains 9 botanical extracts per capsule (see Supplement Facts table below). Older legacy bottle imagery mentions 10 herbs — the printed panel lists 9.",
    bestFor: "Year-round immune support*",
    pairWithSlug: "heart-health",
    lotLabel: "Lot-tracked · Made in India",
    coaNote: "Batch COAs available on request — hello@gopureprana.com",
    benefits: [
      "Supports normal immune function*",
      "Giloy (guduchi), a prized botanical, with elderberry, turmeric and neem, plant extracts long valued for their antioxidant content",
      "9 botanicals in one capsule, each listed with its amount",
      "One vegan capsule a day that fits beside your regular vitamins",
    ],
    servingSize: "1 capsule",
    capsulesPerServing: 1,
    servingsPerContainer: 60,
    capsules: 60,
    ingredients: [
      { name: "Tulsi (Ocimum tenuiflorum) leaf 30:1 extract", amount: "100 mg" },
      { name: "Turmeric (Curcuma longa) underground stem 10:1 extract", amount: "100 mg" },
      { name: "Neem leaf 30:1 extract", amount: "150 mg" },
      { name: "Ashwagandha leaf and flower 20:1 extract", amount: "150 mg" },
      { name: "Elderberry (Sambucus) fruit 10:1 extract", amount: "150 mg" },
      { name: "Giloy leaf 30:1 extract", amount: "150 mg" },
      { name: "Ginger root 10:1 extract", amount: "100 mg" },
      { name: "Cinnamon stem bark 10:1 extract", amount: "100 mg" },
      { name: "Black pepper seed 10:1 extract", amount: "10 mg" },
    ],
    otherIngredients: "Cellulose (vegetable capsule).",
    directions: "Take 1 capsule daily or as directed by a healthcare professional.",
    warnings: STANDARD_WARNING,
    keyHerbs: ["Elderberry", "Giloy", "Tulsi", "Neem", "Turmeric", "Ashwagandha"],
    faq: [
      {
        q: "What is in Pure Prana Elderberry & Giloy?",
        a: "9 botanicals per capsule: tulsi 30:1 extract 100 mg, turmeric 10:1 extract 100 mg, neem 30:1 extract 150 mg, ashwagandha 20:1 extract 150 mg, elderberry 10:1 extract 150 mg, giloy 30:1 extract 150 mg, ginger 10:1 extract 100 mg, cinnamon 10:1 extract 100 mg and black pepper 10:1 extract 10 mg.",
      },
      {
        q: "Is giloy the same as guduchi?",
        a: "Yes. Giloy and guduchi are two names for the traditional Indian botanical Tinospora cordifolia. This formula uses a giloy leaf 30:1 extract, 150 mg per capsule.",
      },
      {
        q: "How many botanicals are in the formula?",
        a: "9 botanicals: elderberry, giloy, tulsi, neem, ashwagandha, turmeric, ginger, cinnamon and black pepper.",
      },
      {
        q: "How do I take it?",
        a: "Take 1 capsule daily, or as directed by a healthcare professional. A bottle holds 60 capsules, a 60-day supply.",
      },
      {
        q: "Where is it made and where can I buy it?",
        a: "It is made in India and sold in the United States on Amazon by Himalayan Farms LLC (DBA Pure Prana).",
      },
    ],
    amazonAsin: "B0G3KPT191",
    category: "Immune Support",
  },
];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}
