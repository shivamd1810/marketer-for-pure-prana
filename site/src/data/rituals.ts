// Single source of truth for all 3 Direct Ritual Boxes on gopureprana.com.
// Every price, SKU, savings figure, and MCF mapping mirrors api/_ritual-plans.js.
//
// Strict compliance rules:
// - FDA DSHEA structure/function language only (every claim ends with "*").
// - Zero disease words (no PCOS, perimenopause, anxiety, inflammation, arthritis,
//   COVID, blood pressure, heart disease, cold, flu, infection, cure/treat/prevent).
// - Use Case 2 (plant-glow-ritual): ZERO hormone words.
// - Use Case 3 (daily-longevity-ritual): gender-neutral (35–65), ZERO blood-pressure,
//   heart-disease, cold, flu, COVID, or hormone words.
// - Per-capsule pricing everywhere (zero "/day" pricing badges).

export type RitualSlug =
  | "daily-glow-ritual"
  | "plant-glow-ritual"
  | "daily-longevity-ritual";

export type RitualKey = "glow" | "plant" | "longevity";

export type RitualPlanKey =
  | "glow_trio_sub"
  | "glow_trio_once"
  | "glow_duo_sub"
  | "glow_duo_once"
  | "plant_trio_sub"
  | "plant_trio_once"
  | "plant_duo_sub"
  | "plant_duo_once"
  | "longevity_trio_sub"
  | "longevity_trio_once"
  | "longevity_duo_sub"
  | "longevity_duo_once";

export interface RitualTierPlan {
  id: RitualPlanKey;
  box: "trio" | "duo";
  freq: "sub" | "once";
  sku: string;
  label: string;
  shortLabel: string;
  contentName: string;
  bottles: number;
  capsules: number;
  badgeText: string;
  price: number;
  priceFormatted: string;
  priceFixed: string;
  amazonTotal: number;
  amazonFormatted: string;
  perCap: string;
  perCapShort: string;
  savings: string;
  savingsPct: string;
  saveText: string;
  cadence: string;
  ctaLabel: string;
  heroImg: string;
  heroAlt: string;
}

export interface RitualPillarDetail {
  productSlug: string;
  displayName: string;
  tagLabel: string;
  metaLine: string;
  summary: string;
  highlights: string[];
  inDuo: boolean;
  sfBadge: string;
  sfMeta: string;
  sfNote?: string;
}

export interface RitualRoutineStep {
  step: string;
  timing: string;
  title: string;
  detail: string;
}

export interface RitualFaq {
  q: string;
  a: string;
}

export interface RitualBox {
  slug: RitualSlug;
  key: RitualKey;
  eyebrow: string;
  title: string;
  shortName: string;
  seoTitle: string;
  seoDescription: string;
  tagline: string;
  targetLine: string;
  hubSummary: string;
  hubBadge?: string;
  heroImage: string;
  heroImageAlt: string;
  duoImage: string;
  duoImageAlt: string;
  duoUsesTrioPhoto: boolean;
  duoNoteText?: string;
  labelThumb: {
    src: string;
    alt: string;
  };
  trioProductSlugs: [string, string, string];
  duoProductSlugs: [string, string];
  trioDesc: string;
  duoDesc: string;
  ashwagandhaNote: string;
  ashwagandhaTrioDaily: string;
  ashwagandhaDuoDaily: string;
  servingCalloutHtml: string;
  lowestPerCap: string;
  lowestPrice: number;
  highestPrice: number;
  maxSavings: string;
  maxSavingsPct: string;
  amazonSingleCapRange: string;
  amazonDuoFormatted: string;
  amazonTrioFormatted: string;
  pills: string[];
  pillars: [RitualPillarDetail, RitualPillarDetail, RitualPillarDetail];
  routineSteps: [RitualRoutineStep, RitualRoutineStep, RitualRoutineStep];
  comparisonHighlight: {
    heading: string;
    vsLabel: string;
    rows: Array<{
      feature: string;
      purePrana: string;
      alternative: string;
      amazonSingles: string;
    }>;
  };
  faqs: RitualFaq[];
  planKeys: {
    trio_sub: RitualPlanKey;
    trio_once: RitualPlanKey;
    duo_sub: RitualPlanKey;
    duo_once: RitualPlanKey;
  };
  plans: {
    trio_sub: RitualTierPlan;
    trio_once: RitualTierPlan;
    duo_sub: RitualTierPlan;
    duo_once: RitualTierPlan;
  };
  schemaDescription: string;
}

export const rituals: RitualBox[] = [
  // ===========================================================================
  // 1. Balance, Glow & Calm Ritual (/daily-glow-ritual)
  // ===========================================================================
  {
    slug: "daily-glow-ritual",
    key: "glow",
    eyebrow: "Direct Exclusive · Women's Daily Ritual",
    title: "Balance, Glow & Calm Ritual",
    shortName: "Balance, Glow & Calm",
    seoTitle: "Balance, Glow & Calm Ritual Box — Duo & Trio | Pure Prana",
    seoDescription:
      "Plant-based daily vegan capsule bundle crafted in India. 3-Bottle Complete Trio from $0.38/capsule ($69) or 2-Bottle Essentials Duo from $0.41/capsule ($49). Free US shipping.",
    tagline: "Daily balance, vegan skin & hair, and stimulant-free calm focus*",
    targetLine: "For women building a simple morning plant-based habit",
    hubSummary:
      "Shatavari + Ashwagandha, L-Glutathione + Vegan Collagen Builder, and Bacopa for calm focus.*",
    hubBadge: "Most Popular",
    heroImage: "/images/editorial/box-balance-glow.webp",
    heroImageAlt:
      "Pure Prana emerald collector's ritual box holding Hormonal Balance, Glutathione & Vegan Collagen Builder, and Bacopa bottles",
    duoImage: "/images/editorial/box-essentials-duo.webp",
    duoImageAlt:
      "Pure Prana emerald collector's box holding Hormonal Balance and Glutathione & Vegan Collagen Builder bottles",
    duoUsesTrioPhoto: false,
    labelThumb: {
      src: "/images/products/skin-hair-nails/supp-facts.webp",
      alt: "Supplement Facts panel for Glutathione & Vegan Collagen Builder",
    },
    trioProductSlugs: ["hormone-balance", "skin-hair-nails", "brain-supplement"],
    duoProductSlugs: ["hormone-balance", "skin-hair-nails"],
    trioDesc: "Hormonal Balance + Vegan Collagen Builder + Bacopa Calm Focus",
    duoDesc: "Hormonal Balance + Vegan Collagen Builder",
    ashwagandhaNote: "Trio 400 mg/day (150 + 250) · Duo 150 mg/day",
    ashwagandhaTrioDaily: "400 mg / day",
    ashwagandhaDuoDaily: "150 mg / day",
    servingCalloutHtml:
      'In the <strong>3-Bottle Complete Trio</strong>, combining Hormonal Balance (<code>150 mg</code> Ashwagandha) with Bacopa &amp; Ashwagandha (<code>250 mg</code> Ashwagandha) totals <strong>400 mg/day Ashwagandha</strong> (within common traditional daily ranges; ask your doctor if taking medications or pregnant/nursing). In the <strong>2-Bottle Duo</strong>, Ashwagandha totals <code>150 mg/day</code>. Also note: at 2 caps/day, Glutathione &amp; Vegan Collagen Builder is a <strong>30-day bottle</strong> (or <strong>60 days at 1 cap/day</strong>, as the printed label permits <em>"1–2 capsules daily"</em>).',
    lowestPerCap: "$0.38 / capsule",
    lowestPrice: 49,
    highestPrice: 79,
    maxSavings: "$20.85",
    maxSavingsPct: "23%",
    amazonSingleCapRange: "$0.50 / capsule",
    amazonDuoFormatted: "$59.90",
    amazonTrioFormatted: "$89.85",
    pills: ["Crafted in India", "100% Vegan Capsules", "COA by Email", "Free US Shipping"],
    pillars: [
      {
        productSlug: "hormone-balance",
        displayName: "Hormonal Balance",
        tagLabel: "In both Duo & Trio",
        metaLine: "Lot R25640 · 60 vegan caps · 1 cap/day",
        summary: "Supports monthly cycle comfort, balance, and everyday calm.*",
        highlights: [
          "Shatavari 10:1 extract — 300 mg",
          "Ashwagandha 20:1 extract — 150 mg",
          "Lot R25640 lists these two extracts only",
        ],
        inDuo: true,
        sfBadge: "Duo & Trio",
        sfMeta: "Lot R25640 · 1 cap / serving · 60 servings",
        sfNote:
          "Lot R25640 label truth: lists only Shatavari 300 mg and Ashwagandha 150 mg while confirming updated bottle artwork.",
      },
      {
        productSlug: "skin-hair-nails",
        displayName: "Glutathione & Vegan Collagen Builder",
        tagLabel: "In both Duo & Trio",
        metaLine: "v2 Lot PPGC60-01 · 30 full 2-cap servings",
        summary:
          "Supports healthy skin, hair, and nails — zero bovine or marine collagen.*",
        highlights: [
          "L-Glutathione (reduced) — 500 mg",
          "Vegan Collagen Builder blend (pea, brown rice, amla, bamboo, guava, moringa) — 500 mg",
          "Biotin — 2,500 mcg · Gotu Kola — 200 mg · Hyaluronic Acid — 120 mg · Vitamin C — 180 mg",
        ],
        inDuo: true,
        sfBadge: "Duo & Trio",
        sfMeta: "2 caps / serving · 30 full servings (or 60 at 1/day)",
      },
      {
        productSlug: "brain-supplement",
        displayName: "Bacopa (Brahmi) & Ashwagandha",
        tagLabel: "Complete 3-Bottle Trio",
        metaLine: "60 vegan caps · 1 cap/day · Stimulant-free",
        summary:
          "Traditional support for memory, calm focus, and everyday mental clarity.*",
        highlights: [
          "Brahmi (Bacopa monnieri) 20:1 — 250 mg",
          "Shankhpushpi 250 mg · Jatamansi 250 mg",
          "Ashwagandha 250 mg · Black Pepper 10 mg (no gotu kola)",
        ],
        inDuo: false,
        sfBadge: "Complete Trio",
        sfMeta: "1 cap / serving · 60 servings",
      },
    ],
    routineSteps: [
      {
        step: "01",
        timing: "Morning · With a Meal",
        title: "One calm glass of water",
        detail:
          "Take 1 Hormonal Balance cap, 1–2 Vegan Collagen caps after food, and (in the Trio) 1 Bacopa cap. Zero scoops or mixing.",
      },
      {
        step: "02",
        timing: "Weeks 2–4 · Consistency",
        title: "Steady plant-based rhythm",
        detail:
          "Traditional herbs are designed for calm, daily use rather than caffeine spikes. Follow your printed bottle directions.",
      },
      {
        step: "03",
        timing: "Day 60 · Easy Refill",
        title: "Automatic or on your terms",
        detail:
          "60-day subscription ships free in protective unbranded packaging. Pause, skip, or cancel anytime before renewal.",
      },
    ],
    comparisonHighlight: {
      heading: "Why Pure Prana Capsules Beat Powders, Gummies & Singles",
      vsLabel: "Powders & Gummies",
      rows: [
        {
          feature: "Added sugar",
          purePrana: "0 g sugar (plant capsules)",
          alternative: "2–6 g sugar per gummy serving",
          amazonSingles: "0 g sugar",
        },
        {
          feature: "Animal collagen / fishy taste",
          purePrana: "None — 100% plant-based builder",
          alternative: "Often bovine or marine scoops",
          amazonSingles: "None",
        },
        {
          feature: "Full mg transparency",
          purePrana: "Every extract & mg listed plainly",
          alternative: "Frequent proprietary blends",
          amazonSingles: "Every extract & mg listed",
        },
        {
          feature: "Per-capsule cost (Sub & Save)",
          purePrana: "$0.38 / capsule (Trio)",
          alternative: "Varies; scoops require mixing",
          amazonSingles: "$0.50 / capsule",
        },
        {
          feature: "Savings vs. Amazon singles",
          purePrana: "Save up to $20.85 (23%)",
          alternative: "—",
          amazonSingles: "$89.85 for 3 bottles",
        },
      ],
    },
    faqs: [
      {
        q: "What is the difference between the Essentials Duo and Complete Trio?",
        a: "The 2-Bottle Essentials Duo (120 vegan capsules) pairs Hormonal Balance with Glutathione & Vegan Collagen Builder. The 3-Bottle Complete Trio (180 vegan capsules) adds Bacopa (Brahmi) & Ashwagandha for calm focus and everyday mental clarity.* Both ship free in the US.",
      },
      {
        q: "How much Ashwagandha is in the Complete Trio vs. the Essentials Duo?",
        a: "In the 2-Bottle Essentials Duo, only Hormonal Balance (lot R25640) contains Ashwagandha — 150 mg per capsule. In the 3-Bottle Complete Trio, combining Hormonal Balance (150 mg) and Bacopa & Ashwagandha (250 mg) totals 400 mg/day. Ask your doctor before use if you take medications or are pregnant or nursing.",
      },
      {
        q: "Does Hormonal Balance include extra herbs shown on older artwork?",
        a: "For current FBA lot R25640, we claim only Shatavari 300 mg and Ashwagandha 150 mg on this site while confirming updated bottle artwork. We do not list Tribulus, Ashoka, Lodhra, or Guduchi for this lot.",
      },
      {
        q: "How long does each bottle last?",
        a: "Hormonal Balance (60 caps, 1/day) and Bacopa & Ashwagandha (60 caps, 1/day) each last 60 days. Glutathione & Vegan Collagen Builder holds 60 capsules — its label permits 1–2 capsules daily after a meal (30 full 2-capsule servings, or 60 days at 1 capsule/day).",
      },
      {
        q: "What box does my order ship in?",
        a: "Collector's emerald box shown for visual presentation. Initial direct test orders ship in protective unbranded outer packaging with free standard US shipping (3–5 business days).",
      },
      {
        q: "Where are formulas crafted, and how do I request a COA?",
        a: "Every Pure Prana bottle is crafted, encapsulated, and sealed at origin in India and imported directly by Himalayan Farms LLC in Spokane, WA. Email hello@gopureprana.com with the lot number printed on your bottle base to receive its batch Certificate of Analysis directly.",
      },
    ],
    planKeys: {
      trio_sub: "glow_trio_sub",
      trio_once: "glow_trio_once",
      duo_sub: "glow_duo_sub",
      duo_once: "glow_duo_once",
    },
    plans: {
      trio_sub: {
        id: "glow_trio_sub",
        box: "trio",
        freq: "sub",
        sku: "pp-ritual-glow-trio-sub",
        label: "3-Bottle Complete Trio (Sub & Save)",
        shortLabel: "Balance & Glow Trio · Sub",
        contentName: "Balance & Glow Ritual Box (3 Bottles · 180 Capsules)",
        bottles: 3,
        capsules: 180,
        badgeText: "3 Bottles · 180 Vegan Caps",
        price: 69,
        priceFormatted: "$69",
        priceFixed: "69.00",
        amazonTotal: 89.85,
        amazonFormatted: "$89.85",
        perCap: "$0.38 / capsule",
        perCapShort: "$0.38/cap",
        savings: "$20.85",
        savingsPct: "23%",
        saveText: "Save $20.85 (23% off Amazon)",
        cadence: "Every 60 days · Easy to pause, skip, or cancel anytime",
        ctaLabel: "Start Complete Trio — $69",
        heroImg: "/images/editorial/box-balance-glow.webp",
        heroAlt: "Pure Prana emerald collector box with Balance, Glow & Calm Trio bottles",
      },
      trio_once: {
        id: "glow_trio_once",
        box: "trio",
        freq: "once",
        sku: "pp-ritual-glow-trio-once",
        label: "3-Bottle Complete Trio (One-Time)",
        shortLabel: "Balance & Glow Trio · Once",
        contentName: "Balance & Glow Ritual Box (3 Bottles · 180 Capsules)",
        bottles: 3,
        capsules: 180,
        badgeText: "3 Bottles · 180 Vegan Caps",
        price: 79,
        priceFormatted: "$79",
        priceFixed: "79.00",
        amazonTotal: 89.85,
        amazonFormatted: "$89.85",
        perCap: "$0.44 / capsule",
        perCapShort: "$0.44/cap",
        savings: "$10.85",
        savingsPct: "12%",
        saveText: "Save $10.85 (12% off Amazon)",
        cadence: "One-time purchase · No recurring billing",
        ctaLabel: "Order Complete Trio — $79",
        heroImg: "/images/editorial/box-balance-glow.webp",
        heroAlt: "Pure Prana emerald collector box with Balance, Glow & Calm Trio bottles",
      },
      duo_sub: {
        id: "glow_duo_sub",
        box: "duo",
        freq: "sub",
        sku: "pp-ritual-glow-duo-sub",
        label: "2-Bottle Essentials Duo (Sub & Save)",
        shortLabel: "Balance & Glow Duo · Sub",
        contentName: "Balance & Glow Essentials Duo (2 Bottles · 120 Capsules)",
        bottles: 2,
        capsules: 120,
        badgeText: "2 Bottles · 120 Vegan Caps",
        price: 49,
        priceFormatted: "$49",
        priceFixed: "49.00",
        amazonTotal: 59.9,
        amazonFormatted: "$59.90",
        perCap: "$0.41 / capsule",
        perCapShort: "$0.41/cap",
        savings: "$10.90",
        savingsPct: "18%",
        saveText: "Save $10.90 (18% off Amazon)",
        cadence: "Every 60 days · Easy to pause, skip, or cancel anytime",
        ctaLabel: "Start Essentials Duo — $49",
        heroImg: "/images/editorial/box-essentials-duo.webp",
        heroAlt: "Pure Prana emerald collector box with Essentials Duo bottles",
      },
      duo_once: {
        id: "glow_duo_once",
        box: "duo",
        freq: "once",
        sku: "pp-ritual-glow-duo-once",
        label: "2-Bottle Essentials Duo (One-Time)",
        shortLabel: "Balance & Glow Duo · Once",
        contentName: "Balance & Glow Essentials Duo (2 Bottles · 120 Capsules)",
        bottles: 2,
        capsules: 120,
        badgeText: "2 Bottles · 120 Vegan Caps",
        price: 55,
        priceFormatted: "$55",
        priceFixed: "55.00",
        amazonTotal: 59.9,
        amazonFormatted: "$59.90",
        perCap: "$0.46 / capsule",
        perCapShort: "$0.46/cap",
        savings: "$4.90",
        savingsPct: "8%",
        saveText: "Save $4.90 (8% off Amazon)",
        cadence: "One-time purchase · No recurring billing",
        ctaLabel: "Order Essentials Duo — $55",
        heroImg: "/images/editorial/box-essentials-duo.webp",
        heroAlt: "Pure Prana emerald collector box with Essentials Duo bottles",
      },
    },
    schemaDescription:
      "Curated plant-based vegan capsule bundle crafted in India: 2-Bottle Essentials Duo (120 capsules) and 3-Bottle Complete Trio (180 capsules). Imported by Himalayan Farms LLC, Spokane, WA.",
  },

  // ===========================================================================
  // 2. Vegan Beauty & Daily Defense Ritual (/plant-glow-ritual)
  //    STRICT GUARDRAIL: ZERO hormone words anywhere on this page!
  // ===========================================================================
  {
    slug: "plant-glow-ritual",
    key: "plant",
    eyebrow: "Direct Exclusive · 100% Plant-Based Stack",
    title: "Vegan Beauty & Daily Defense Ritual",
    shortName: "Vegan Beauty & Defense",
    seoTitle: "Vegan Beauty & Daily Defense Ritual Box | Pure Prana",
    seoDescription:
      "100% plant-based botanical capsules crafted in India: L-Glutathione, Vegan Collagen Builder, Bacopa, and Elderberry & Giloy. From $0.36/capsule ($65). Free US shipping.",
    tagline: "Plant-based skin, hair & nails, calm focus, and everyday botanical defense*",
    targetLine: "For plant-based adults seeking zero animal collagen & year-round defense",
    hubSummary:
      "L-Glutathione + Vegan Collagen Builder, Bacopa calm focus, and 9-botanical Elderberry & Giloy.*",
    hubBadge: "100% Plant Stack",
    heroImage: "/images/editorial/box-plant-defense.webp",
    heroImageAlt:
      "Pure Prana emerald collector's frame holding Glutathione & Vegan Collagen Builder, Bacopa, and Elderberry & Giloy bottles",
    duoImage: "/images/editorial/box-plant-defense.webp",
    duoImageAlt:
      "Pure Prana Plant Beauty & Defense botanical bottles in emerald presentation frame",
    duoUsesTrioPhoto: true,
    duoNoteText: "3-bottle collection pictured; 2-Bottle Duo ships Vegan Collagen Builder + Elderberry & Giloy.",
    labelThumb: {
      src: "/images/products/skin-hair-nails/supp-facts.webp",
      alt: "Supplement Facts panel for Glutathione & Vegan Collagen Builder",
    },
    trioProductSlugs: ["skin-hair-nails", "brain-supplement", "immunity-booster"],
    duoProductSlugs: ["skin-hair-nails", "immunity-booster"],
    trioDesc: "Vegan Collagen Builder + Bacopa Calm Focus + Elderberry & Giloy (9 botanicals)",
    duoDesc: "Vegan Collagen Builder + Elderberry & Giloy (9 botanicals)",
    ashwagandhaNote: "Trio 400 mg/day (250 + 150) · Duo 150 mg/day",
    ashwagandhaTrioDaily: "400 mg / day",
    ashwagandhaDuoDaily: "150 mg / day",
    servingCalloutHtml:
      'In the <strong>3-Bottle Complete Trio</strong>, combining Bacopa &amp; Ashwagandha (<code>250 mg</code> Ashwagandha) with Elderberry &amp; Giloy (<code>150 mg</code> Ashwagandha) totals <strong>400 mg/day Ashwagandha</strong> (within common traditional daily ranges; ask your doctor if taking medications or pregnant/nursing). In the <strong>2-Bottle Duo</strong>, Ashwagandha totals <code>150 mg/day</code>. Note: at 2 caps/day, Glutathione &amp; Vegan Collagen Builder is a <strong>30-day bottle</strong> (or <strong>60 days at 1 cap/day</strong>, as the printed label permits <em>"1–2 capsules daily"</em>).',
    lowestPerCap: "$0.36 / capsule",
    lowestPrice: 45,
    highestPrice: 75,
    maxSavings: "$19.85",
    maxSavingsPct: "23%",
    amazonSingleCapRange: "$0.42–$0.50 / capsule",
    amazonDuoFormatted: "$54.90",
    amazonTrioFormatted: "$84.85",
    pills: ["Crafted in India", "Zero Animal Collagen", "COA by Email", "Free US Shipping"],
    pillars: [
      {
        productSlug: "skin-hair-nails",
        displayName: "Glutathione & Vegan Collagen Builder",
        tagLabel: "In both Duo & Trio",
        metaLine: "v2 Lot PPGC60-01 · 30 full 2-cap servings",
        summary:
          "Supports healthy skin, hair, and nails — zero bovine or marine collagen.*",
        highlights: [
          "L-Glutathione (reduced) — 500 mg",
          "Vegan Collagen Builder blend (pea, brown rice, amla, bamboo, guava, moringa) — 500 mg",
          "Biotin — 2,500 mcg · Gotu Kola — 200 mg · Hyaluronic Acid — 120 mg · Vitamin C — 180 mg",
        ],
        inDuo: true,
        sfBadge: "Duo & Trio",
        sfMeta: "2 caps / serving · 30 full servings (or 60 at 1/day)",
      },
      {
        productSlug: "brain-supplement",
        displayName: "Bacopa (Brahmi) & Ashwagandha",
        tagLabel: "Complete 3-Bottle Trio",
        metaLine: "60 vegan caps · 1 cap/day · Stimulant-free",
        summary:
          "Traditional support for memory, calm focus, and everyday mental clarity.*",
        highlights: [
          "Brahmi (Bacopa monnieri) 20:1 — 250 mg",
          "Shankhpushpi 250 mg · Jatamansi 250 mg",
          "Ashwagandha 250 mg · Black Pepper 10 mg (no gotu kola)",
        ],
        inDuo: false,
        sfBadge: "Complete Trio",
        sfMeta: "1 cap / serving · 60 servings",
      },
      {
        productSlug: "immunity-booster",
        displayName: "Elderberry & Giloy",
        tagLabel: "In both Duo & Trio",
        metaLine: "9 botanicals · 60 vegan caps · 1 cap/day",
        summary:
          "Nine measured botanical extracts supporting normal immune function and daily wellness.*",
        highlights: [
          "Elderberry 150 mg · Giloy (guduchi) 150 mg · Neem 150 mg",
          "Ashwagandha 150 mg · Tulsi 100 mg · Turmeric 100 mg",
          "Ginger 100 mg · Cinnamon 100 mg · Black Pepper 10 mg",
        ],
        inDuo: true,
        sfBadge: "Duo & Trio",
        sfMeta: "9 botanicals · 1 cap / serving · 60 servings",
        sfNote:
          "Exact label count: 9 botanical extracts per capsule (legacy graphic imagery notes 10; the printed Supplement Facts lists 9).",
      },
    ],
    routineSteps: [
      {
        step: "01",
        timing: "Morning · After a Meal",
        title: "Pure plants, zero scoops",
        detail:
          "Take 1–2 Vegan Collagen Builder caps after breakfast, 1 Elderberry & Giloy cap, and (in the Trio) 1 Bacopa cap with water.",
      },
      {
        step: "02",
        timing: "Weeks 2–4 · Daily Rhythm",
        title: "No caffeine spikes or sugar",
        detail:
          "A calm plant-based stack built for consistent everyday wellness — zero gelatin, zero fishy powders, zero gummies.",
      },
      {
        step: "03",
        timing: "Day 60 · Easy Refill",
        title: "Delivered on your schedule",
        detail:
          "Free standard US shipping every 60 days in protective unbranded packaging. Pause, skip, or cancel anytime.",
      },
    ],
    comparisonHighlight: {
      heading: "Why Plant Capsules Beat Scoop Powders & Gummies",
      vsLabel: "Powders & Gummies",
      rows: [
        {
          feature: "Animal collagen / gelatin",
          purePrana: "None — 100% vegetable capsules",
          alternative: "Often bovine, marine, or gelatin",
          amazonSingles: "None",
        },
        {
          feature: "Added sugar",
          purePrana: "0 g sugar",
          alternative: "2–6 g sugar per gummy serving",
          amazonSingles: "0 g sugar",
        },
        {
          feature: "Measured botanical extracts",
          purePrana: "Every mg printed on label",
          alternative: "Frequent proprietary blends",
          amazonSingles: "Every mg printed on label",
        },
        {
          feature: "Per-capsule cost (Sub & Save)",
          purePrana: "$0.36 / capsule (Trio)",
          alternative: "Requires measuring & mixing",
          amazonSingles: "$0.42–$0.50 / capsule",
        },
        {
          feature: "Savings vs. Amazon singles",
          purePrana: "Save up to $19.85 (23%)",
          alternative: "—",
          amazonSingles: "$84.85 for 3 bottles",
        },
      ],
    },
    faqs: [
      {
        q: "Is this entire box 100% vegan and free of animal collagen?",
        a: "Yes. Every bottle uses vegetable (cellulose/HPMC) capsules. Glutathione & Vegan Collagen Builder uses a plant-based builder blend (pea protein isolate, brown rice protein, amla fruit, bamboo shoot, guava leaf, and moringa leaf extracts) with zero bovine, marine, or fish-sourced collagen.",
      },
      {
        q: "What is the difference between the Trio and the Duo?",
        a: "The 2-Bottle Duo (120 caps) pairs Glutathione & Vegan Collagen Builder with Elderberry & Giloy (9 botanicals). The 3-Bottle Complete Trio (180 caps) adds Bacopa (Brahmi) & Ashwagandha for calm focus and memory support.* Both ship free in the US.",
      },
      {
        q: "How much Ashwagandha is in the Trio vs. the Duo?",
        a: "In the 2-Bottle Duo, Elderberry & Giloy provides 150 mg/day of Ashwagandha. In the 3-Bottle Complete Trio, combining Bacopa & Ashwagandha (250 mg) with Elderberry & Giloy (150 mg) totals 400 mg/day. Ask your doctor before use if you take medications or are pregnant or nursing.",
      },
      {
        q: "How many botanicals are in Elderberry & Giloy?",
        a: "Exactly 9 botanical extracts per capsule: tulsi, turmeric, neem, ashwagandha, elderberry, giloy (guduchi), ginger, cinnamon, and black pepper — all listed individually with milligram amounts.",
      },
      {
        q: "How long does each bottle last?",
        a: "Bacopa & Ashwagandha (60 caps, 1/day) and Elderberry & Giloy (60 caps, 1/day) each last 60 days. Glutathione & Vegan Collagen Builder holds 60 capsules — its label permits 1–2 capsules daily after a meal (30 full 2-capsule servings, or 60 days at 1 capsule/day).",
      },
      {
        q: "What packaging is used, and how do I request a COA?",
        a: "Presentation frame shown for imagery. Initial direct test orders ship in protective unbranded outer packaging with free standard US shipping (3–5 business days). Every bottle carries a lot number on its base — email hello@gopureprana.com with your lot number for the batch Certificate of Analysis.",
      },
    ],
    planKeys: {
      trio_sub: "plant_trio_sub",
      trio_once: "plant_trio_once",
      duo_sub: "plant_duo_sub",
      duo_once: "plant_duo_once",
    },
    plans: {
      trio_sub: {
        id: "plant_trio_sub",
        box: "trio",
        freq: "sub",
        sku: "pp-ritual-plant-trio-sub",
        label: "3-Bottle Plant Trio (Sub & Save)",
        shortLabel: "Vegan Beauty Trio · Sub",
        contentName: "Plant Beauty & Defense Ritual Box (3 Bottles · 180 Capsules)",
        bottles: 3,
        capsules: 180,
        badgeText: "3 Bottles · 180 Vegan Caps",
        price: 65,
        priceFormatted: "$65",
        priceFixed: "65.00",
        amazonTotal: 84.85,
        amazonFormatted: "$84.85",
        perCap: "$0.36 / capsule",
        perCapShort: "$0.36/cap",
        savings: "$19.85",
        savingsPct: "23%",
        saveText: "Save $19.85 (23% off Amazon)",
        cadence: "Every 60 days · Easy to pause, skip, or cancel anytime",
        ctaLabel: "Start Plant Trio — $65",
        heroImg: "/images/editorial/box-plant-defense.webp",
        heroAlt: "Pure Prana Plant Beauty & Defense 3-bottle ritual frame",
      },
      trio_once: {
        id: "plant_trio_once",
        box: "trio",
        freq: "once",
        sku: "pp-ritual-plant-trio-once",
        label: "3-Bottle Plant Trio (One-Time)",
        shortLabel: "Vegan Beauty Trio · Once",
        contentName: "Plant Beauty & Defense Ritual Box (3 Bottles · 180 Capsules)",
        bottles: 3,
        capsules: 180,
        badgeText: "3 Bottles · 180 Vegan Caps",
        price: 75,
        priceFormatted: "$75",
        priceFixed: "75.00",
        amazonTotal: 84.85,
        amazonFormatted: "$84.85",
        perCap: "$0.42 / capsule",
        perCapShort: "$0.42/cap",
        savings: "$9.85",
        savingsPct: "12%",
        saveText: "Save $9.85 (12% off Amazon)",
        cadence: "One-time purchase · No recurring billing",
        ctaLabel: "Order Plant Trio — $75",
        heroImg: "/images/editorial/box-plant-defense.webp",
        heroAlt: "Pure Prana Plant Beauty & Defense 3-bottle ritual frame",
      },
      duo_sub: {
        id: "plant_duo_sub",
        box: "duo",
        freq: "sub",
        sku: "pp-ritual-plant-duo-sub",
        label: "2-Bottle Plant Duo (Sub & Save)",
        shortLabel: "Vegan Beauty Duo · Sub",
        contentName: "Plant Beauty & Defense Duo (2 Bottles · 120 Capsules)",
        bottles: 2,
        capsules: 120,
        badgeText: "2 Bottles · 120 Vegan Caps",
        price: 45,
        priceFormatted: "$45",
        priceFixed: "45.00",
        amazonTotal: 54.9,
        amazonFormatted: "$54.90",
        perCap: "$0.38 / capsule",
        perCapShort: "$0.38/cap",
        savings: "$9.90",
        savingsPct: "18%",
        saveText: "Save $9.90 (18% off Amazon)",
        cadence: "Every 60 days · Easy to pause, skip, or cancel anytime",
        ctaLabel: "Start Plant Duo — $45",
        heroImg: "/images/editorial/box-plant-defense.webp",
        heroAlt: "Pure Prana Plant Beauty & Defense bottles (2-bottle Duo ships Vegan Collagen + Elderberry & Giloy)",
      },
      duo_once: {
        id: "plant_duo_once",
        box: "duo",
        freq: "once",
        sku: "pp-ritual-plant-duo-once",
        label: "2-Bottle Plant Duo (One-Time)",
        shortLabel: "Vegan Beauty Duo · Once",
        contentName: "Plant Beauty & Defense Duo (2 Bottles · 120 Capsules)",
        bottles: 2,
        capsules: 120,
        badgeText: "2 Bottles · 120 Vegan Caps",
        price: 52,
        priceFormatted: "$52",
        priceFixed: "52.00",
        amazonTotal: 54.9,
        amazonFormatted: "$54.90",
        perCap: "$0.43 / capsule",
        perCapShort: "$0.43/cap",
        savings: "$2.90",
        savingsPct: "5%",
        saveText: "Save $2.90 (5% off Amazon)",
        cadence: "One-time purchase · No recurring billing",
        ctaLabel: "Order Plant Duo — $52",
        heroImg: "/images/editorial/box-plant-defense.webp",
        heroAlt: "Pure Prana Plant Beauty & Defense bottles (2-bottle Duo ships Vegan Collagen + Elderberry & Giloy)",
      },
    },
    schemaDescription:
      "100% plant-based vegan capsule bundle crafted in India: Glutathione & Vegan Collagen Builder, Bacopa (Brahmi), and Elderberry & Giloy (9 botanicals). Imported by Himalayan Farms LLC, Spokane, WA.",
  },

  // ===========================================================================
  // 3. Calm Focus & Daily Longevity Ritual (/daily-longevity-ritual)
  //    STRICT GUARDRAIL: Gender-neutral (35–65); ZERO BP / heart-disease /
  //    cold / flu / COVID / hormone words!
  // ===========================================================================
  {
    slug: "daily-longevity-ritual",
    key: "longevity",
    eyebrow: "Direct Exclusive · Daily Vitality Stack",
    title: "Calm Focus & Daily Longevity Ritual",
    shortName: "Calm Focus & Longevity",
    seoTitle: "Calm Focus & Daily Longevity Ritual Box | Pure Prana",
    seoDescription:
      "Gender-neutral plant-based vegan capsule stack crafted in India: Bacopa, Arjuna & Hawthorn, and Elderberry & Giloy. Lowest cost at $0.34/capsule ($62). Free US shipping.",
    tagline: "Three classic plant-based pillars for focus, circulation & daily resilience*",
    targetLine: "For adults 35–65 looking for steady, caffeine-free daily support",
    hubSummary:
      "Bacopa (Brahmi) & Ashwagandha, 8-botanical Arjuna & Hawthorn, and 9-botanical Elderberry & Giloy.*",
    hubBadge: "Best Value · $0.34/cap",
    heroImage: "/images/editorial/box-calm-longevity.webp",
    heroImageAlt:
      "Pure Prana emerald collector's ritual box holding Bacopa, Arjuna & Hawthorn, and Elderberry & Giloy bottles",
    duoImage: "/images/editorial/box-calm-longevity.webp",
    duoImageAlt:
      "Pure Prana Calm Focus & Longevity bottles in emerald collector's box",
    duoUsesTrioPhoto: true,
    duoNoteText: "3-bottle collection pictured; 2-Bottle Duo ships Bacopa + Arjuna & Hawthorn.",
    labelThumb: {
      src: "/images/products/brain-supplement/supp-facts.webp",
      alt: "Supplement Facts panel for Bacopa (Brahmi) & Ashwagandha",
    },
    trioProductSlugs: ["brain-supplement", "heart-health", "immunity-booster"],
    duoProductSlugs: ["brain-supplement", "heart-health"],
    trioDesc: "Bacopa Calm Focus + Arjuna & Hawthorn (8 extracts) + Elderberry & Giloy (9 botanicals)",
    duoDesc: "Bacopa Calm Focus + Arjuna & Hawthorn (8 extracts)",
    ashwagandhaNote: "Trio 400 mg/day (250 + 150) · Duo 250 mg/day",
    ashwagandhaTrioDaily: "400 mg / day",
    ashwagandhaDuoDaily: "250 mg / day",
    servingCalloutHtml:
      'In the <strong>3-Bottle Complete Trio</strong>, combining Bacopa &amp; Ashwagandha (<code>250 mg</code> Ashwagandha) with Elderberry &amp; Giloy (<code>150 mg</code> Ashwagandha) totals <strong>400 mg/day Ashwagandha</strong> (within common traditional daily ranges; ask your doctor if taking medications). In the <strong>2-Bottle Duo</strong>, Ashwagandha totals <code>250 mg/day</code>. Every bottle in this stack holds <strong>60 vegan capsules</strong> at 1 capsule daily — a true full 60-day supply across all three bottles.',
    lowestPerCap: "$0.34 / capsule",
    lowestPrice: 45,
    highestPrice: 72,
    maxSavings: "$17.85",
    maxSavingsPct: "22%",
    amazonSingleCapRange: "$0.42–$0.50 / capsule",
    amazonDuoFormatted: "$54.90",
    amazonTrioFormatted: "$79.85",
    pills: ["Crafted in India", "True 60-Day Supply", "COA by Email", "Free US Shipping"],
    pillars: [
      {
        productSlug: "brain-supplement",
        displayName: "Bacopa (Brahmi) & Ashwagandha",
        tagLabel: "In both Duo & Trio",
        metaLine: "60 vegan caps · 1 cap/day · Stimulant-free",
        summary:
          "Plant-based support for memory, steady focus, and mental clarity.*",
        highlights: [
          "Brahmi (Bacopa monnieri) 20:1 — 250 mg",
          "Shankhpushpi 250 mg · Jatamansi 250 mg",
          "Ashwagandha 250 mg · Black Pepper 10 mg (no gotu kola)",
        ],
        inDuo: true,
        sfBadge: "Duo & Trio",
        sfMeta: "1 cap / serving · 60 servings",
      },
      {
        productSlug: "heart-health",
        displayName: "Arjuna & Hawthorn",
        tagLabel: "In both Duo & Trio",
        metaLine: "8 botanicals · 60 vegan caps · 1 cap/day",
        summary:
          "Classic bark and botanical blend supporting normal vascular wellness as part of a healthy lifestyle.*",
        highlights: [
          "Arjuna stem bark 20:1 — 400 mg",
          "Beet root 150 mg · Grape seed 150 mg · Olive leaf 100 mg",
          "Hawthorn 100 mg · Garlic 50 mg · Ginger 50 mg · Black Pepper 10 mg (no CoQ10 or omega-3)",
        ],
        inDuo: true,
        sfBadge: "Duo & Trio",
        sfMeta: "8 botanicals · 1 cap / serving · 60 servings",
        sfNote:
          "Formula truth: contains no CoQ10 and no omega-3 — only the 8 listed botanical extracts.",
      },
      {
        productSlug: "immunity-booster",
        displayName: "Elderberry & Giloy",
        tagLabel: "Complete 3-Bottle Trio",
        metaLine: "9 botanicals · 60 vegan caps · 1 cap/day",
        summary:
          "Nine measured botanical extracts supporting normal immune function and everyday vitality.*",
        highlights: [
          "Elderberry 150 mg · Giloy (guduchi) 150 mg · Neem 150 mg",
          "Ashwagandha 150 mg · Tulsi 100 mg · Turmeric 100 mg",
          "Ginger 100 mg · Cinnamon 100 mg · Black Pepper 10 mg",
        ],
        inDuo: false,
        sfBadge: "Complete Trio",
        sfMeta: "9 botanicals · 1 cap / serving · 60 servings",
        sfNote:
          "Exact label count: 9 botanical extracts per capsule (legacy graphic imagery notes 10; the printed Supplement Facts lists 9).",
      },
    ],
    routineSteps: [
      {
        step: "01",
        timing: "Morning · With Breakfast",
        title: "Simple 3-capsule daily stack",
        detail:
          "Take 1 Bacopa cap, 1 Arjuna & Hawthorn cap, and (in the Trio) 1 Elderberry & Giloy cap with a glass of water.",
      },
      {
        step: "02",
        timing: "Weeks 2–8 · Full 60 Days",
        title: "Calm, stimulant-free habit",
        detail:
          "No caffeine, no jitters, and all three bottles finish together on day 60 at one capsule daily per bottle.",
      },
      {
        step: "03",
        timing: "Day 60 · Easy Refill",
        title: "Lowest per-capsule price",
        detail:
          "At $0.34/capsule in the 60-day Trio subscription, refills ship free in protective unbranded packaging. Pause anytime.",
      },
    ],
    comparisonHighlight: {
      heading: "Why One Cohesive Stack Beats Piecing Bottles Together",
      vsLabel: "Single-Herb Gummies / Powders",
      rows: [
        {
          feature: "Per-capsule value (Sub & Save)",
          purePrana: "$0.34 / capsule (Trio)",
          alternative: "Often $0.55–$0.90 / serving",
          amazonSingles: "$0.42–$0.50 / capsule",
        },
        {
          feature: "Synchronized 60-day supply",
          purePrana: "Yes — all 3 bottles are 1 cap/day",
          alternative: "Mismatched serving counts",
          amazonSingles: "60 caps per bottle",
        },
        {
          feature: "Caffeine / added sugar",
          purePrana: "0 mg caffeine · 0 g sugar",
          alternative: "Gummies add 2–6 g sugar",
          amazonSingles: "0 mg caffeine · 0 g sugar",
        },
        {
          feature: "Full mg transparency",
          purePrana: "22 measured botanical rows listed",
          alternative: "Common proprietary blends",
          amazonSingles: "Full mg listed",
        },
        {
          feature: "Savings vs. Amazon singles",
          purePrana: "Save up to $17.85 (22%)",
          alternative: "—",
          amazonSingles: "$79.85 for 3 bottles",
        },
      ],
    },
    faqs: [
      {
        q: "Who is the Calm Focus & Daily Longevity Ritual built for?",
        a: "Adults (men and women, typically 35–65) looking for a straightforward, stimulant-free daily routine combining three plant-based pillars: mind clarity, normal vascular wellness, and everyday immune resilience.*",
      },
      {
        q: "Do all three bottles really last the full 60 days?",
        a: "Yes. Bacopa & Ashwagandha, Arjuna & Hawthorn, and Elderberry & Giloy each hold 60 vegetable capsules with a printed serving size of 1 capsule daily — so every bottle finishes together on day 60.",
      },
      {
        q: "Does Arjuna & Hawthorn contain CoQ10 or omega-3?",
        a: "No. It contains only 8 botanical extracts: arjuna stem bark (400 mg), beet root (150 mg), grape seed (150 mg), olive leaf (100 mg), hawthorn leaves and flowers (100 mg), garlic (50 mg), ginger (50 mg), and black pepper (10 mg).",
      },
      {
        q: "How much Ashwagandha is in the Trio vs. the Duo?",
        a: "In the 2-Bottle Duo (Bacopa + Arjuna & Hawthorn), only Bacopa contains Ashwagandha — 250 mg/day. In the 3-Bottle Complete Trio, adding Elderberry & Giloy (150 mg) brings total Ashwagandha to 400 mg/day. Ask your doctor before use if you take medications.",
      },
      {
        q: "How many botanicals are in Elderberry & Giloy?",
        a: "Exactly 9 botanical extracts per capsule: tulsi, turmeric, neem, ashwagandha, elderberry, giloy (guduchi), ginger, cinnamon, and black pepper — all listed with exact milligram amounts.",
      },
      {
        q: "What box does my order ship in, and how do I request a COA?",
        a: "Collector's emerald box shown for presentation. Initial direct test orders ship in protective unbranded outer packaging with free standard US shipping (3–5 business days). Every bottle carries a lot number on its base — email hello@gopureprana.com with your lot number to receive the batch Certificate of Analysis.",
      },
    ],
    planKeys: {
      trio_sub: "longevity_trio_sub",
      trio_once: "longevity_trio_once",
      duo_sub: "longevity_duo_sub",
      duo_once: "longevity_duo_once",
    },
    plans: {
      trio_sub: {
        id: "longevity_trio_sub",
        box: "trio",
        freq: "sub",
        sku: "pp-ritual-longevity-trio-sub",
        label: "3-Bottle Longevity Trio (Sub & Save)",
        shortLabel: "Longevity Trio · Sub",
        contentName: "Calm Focus & Longevity Ritual Box (3 Bottles · 180 Capsules)",
        bottles: 3,
        capsules: 180,
        badgeText: "3 Bottles · 180 Vegan Caps",
        price: 62,
        priceFormatted: "$62",
        priceFixed: "62.00",
        amazonTotal: 79.85,
        amazonFormatted: "$79.85",
        perCap: "$0.34 / capsule",
        perCapShort: "$0.34/cap",
        savings: "$17.85",
        savingsPct: "22%",
        saveText: "Save $17.85 (22% off Amazon)",
        cadence: "Every 60 days · Easy to pause, skip, or cancel anytime",
        ctaLabel: "Start Longevity Trio — $62",
        heroImg: "/images/editorial/box-calm-longevity.webp",
        heroAlt: "Pure Prana Calm Focus & Longevity 3-bottle ritual box",
      },
      trio_once: {
        id: "longevity_trio_once",
        box: "trio",
        freq: "once",
        sku: "pp-ritual-longevity-trio-once",
        label: "3-Bottle Longevity Trio (One-Time)",
        shortLabel: "Longevity Trio · Once",
        contentName: "Calm Focus & Longevity Ritual Box (3 Bottles · 180 Capsules)",
        bottles: 3,
        capsules: 180,
        badgeText: "3 Bottles · 180 Vegan Caps",
        price: 72,
        priceFormatted: "$72",
        priceFixed: "72.00",
        amazonTotal: 79.85,
        amazonFormatted: "$79.85",
        perCap: "$0.40 / capsule",
        perCapShort: "$0.40/cap",
        savings: "$7.85",
        savingsPct: "10%",
        saveText: "Save $7.85 (10% off Amazon)",
        cadence: "One-time purchase · No recurring billing",
        ctaLabel: "Order Longevity Trio — $72",
        heroImg: "/images/editorial/box-calm-longevity.webp",
        heroAlt: "Pure Prana Calm Focus & Longevity 3-bottle ritual box",
      },
      duo_sub: {
        id: "longevity_duo_sub",
        box: "duo",
        freq: "sub",
        sku: "pp-ritual-longevity-duo-sub",
        label: "2-Bottle Longevity Duo (Sub & Save)",
        shortLabel: "Longevity Duo · Sub",
        contentName: "Calm Focus & Longevity Duo (2 Bottles · 120 Capsules)",
        bottles: 2,
        capsules: 120,
        badgeText: "2 Bottles · 120 Vegan Caps",
        price: 45,
        priceFormatted: "$45",
        priceFixed: "45.00",
        amazonTotal: 54.9,
        amazonFormatted: "$54.90",
        perCap: "$0.38 / capsule",
        perCapShort: "$0.38/cap",
        savings: "$9.90",
        savingsPct: "18%",
        saveText: "Save $9.90 (18% off Amazon)",
        cadence: "Every 60 days · Easy to pause, skip, or cancel anytime",
        ctaLabel: "Start Longevity Duo — $45",
        heroImg: "/images/editorial/box-calm-longevity.webp",
        heroAlt: "Pure Prana Calm Focus & Longevity bottles (2-bottle Duo ships Bacopa + Arjuna & Hawthorn)",
      },
      duo_once: {
        id: "longevity_duo_once",
        box: "duo",
        freq: "once",
        sku: "pp-ritual-longevity-duo-once",
        label: "2-Bottle Longevity Duo (One-Time)",
        shortLabel: "Longevity Duo · Once",
        contentName: "Calm Focus & Longevity Duo (2 Bottles · 120 Capsules)",
        bottles: 2,
        capsules: 120,
        badgeText: "2 Bottles · 120 Vegan Caps",
        price: 52,
        priceFormatted: "$52",
        priceFixed: "52.00",
        amazonTotal: 54.9,
        amazonFormatted: "$54.90",
        perCap: "$0.43 / capsule",
        perCapShort: "$0.43/cap",
        savings: "$2.90",
        savingsPct: "5%",
        saveText: "Save $2.90 (5% off Amazon)",
        cadence: "One-time purchase · No recurring billing",
        ctaLabel: "Order Longevity Duo — $52",
        heroImg: "/images/editorial/box-calm-longevity.webp",
        heroAlt: "Pure Prana Calm Focus & Longevity bottles (2-bottle Duo ships Bacopa + Arjuna & Hawthorn)",
      },
    },
    schemaDescription:
      "Gender-neutral plant-based vegan capsule stack crafted in India: Bacopa (Brahmi) & Ashwagandha, Arjuna & Hawthorn (8 botanicals), and Elderberry & Giloy (9 botanicals). Imported by Himalayan Farms LLC, Spokane, WA.",
  },
];

export function getRitual(slug: RitualSlug): RitualBox {
  const found = rituals.find((r) => r.slug === slug);
  if (!found) throw new Error(`Ritual not found: ${slug}`);
  return found;
}

export function getOtherRituals(slug: RitualSlug): RitualBox[] {
  return rituals.filter((r) => r.slug !== slug);
}
