// 30-Day Ritual Plans — one per product, keyed by product slug.
// Powers /free-wellnessplan/<slug> pages (post-purchase, reached from the QR
// code on the bottle insert; noindex). Structure/function language only:
// never "treat", "cure", "prevent", or disease names.
//
// Dosing MUST match the label directions in src/data/products.ts (from the
// label-checked changes.csv). Every Pure Prana formula is 1 capsule a day,
// except Glutathione & Vegan Collagen Builder: 1-2 capsules daily after a
// meal (serving size 2 capsules, 30 servings).

export interface RoadmapStage {
  period: string;
  guidance: string;
}

export interface RitualPlan {
  slug: string;
  /** The routine the buyer is building, used in headlines ("a steady daily routine") */
  outcome: string;
  dosing: string;
  roadmap: RoadmapStage[];
  pairings: string[];
  mistakes: string[];
  crossSellSlug: string;
  crossSellReason: string;
}

export const plans: Record<string, RitualPlan> = {
  "power-blend": {
    slug: "power-blend",
    outcome: "a steady daily energy routine",
    dosing:
      "Take 1 capsule a day with water (serving size: 1 capsule). You can take it at any time of day; most people pick breakfast so they never forget. Do not exceed the daily limit of 1 capsule.",
    roadmap: [
      { period: "Days 1–3", guidance: "Lock in the habit. Put the bottle next to your coffee maker or breakfast plate so you never skip." },
      { period: "Week 1", guidance: "Your routine settles in. Adaptogens like ashwagandha are traditionally taken daily over weeks, so consistency matters more than anything you feel yet." },
      { period: "Weeks 2–3", guidance: "Keep the same time every day. Notice how your days feel compared with day 1, without changing anything else at once." },
      { period: "Week 4", guidance: "Check in on how your energy and stress feel vs. day 1. A 60-count bottle lasts 60 days at 1 a day, so you are not even halfway." },
    ],
    pairings: [
      "A protein-forward breakfast alongside your capsule",
      "10 minutes of morning movement (walk, stretch, or light weights)",
      "Steady hydration through the day",
    ],
    mistakes: [
      "Taking it at a different time every day: pick one time and keep it",
      "Skipping days: adaptogens are traditionally taken daily",
      "Quitting at day 5 because you don't \"feel it\" yet",
      "Doubling up after a missed dose: just take your normal 1 capsule the next day",
      "Storing the bottle somewhere hot and humid (like a bathroom shelf)",
    ],
    crossSellSlug: "brain-supplement",
    crossSellReason: "A stimulant-free brahmi blend for focus, also 1 capsule a day.",
  },

  "hormone-balance": {
    slug: "hormone-balance",
    outcome: "a steady routine through your monthly cycle",
    dosing:
      "Take 1 capsule daily or as directed by a healthcare professional. For best results, the label suggests using it continuously for 31 days. Morning or evening both work: choose the time you'll never skip, and take it with a meal if that helps you remember.",
    roadmap: [
      { period: "Days 1–3", guidance: "Anchor the habit to something you already do daily, like breakfast or your evening wind-down." },
      { period: "Week 1", guidance: "Your body is getting acquainted. Herbs like shatavari and ashwagandha are traditionally taken daily, gently and over time." },
      { period: "Weeks 2–3", guidance: "Stay consistent right through your cycle. Jot down how you feel each week so you can compare honestly later." },
      { period: "Week 4", guidance: "Day 31 is the milestone on the label. Note what's shifted. A 60-capsule bottle lasts 60 days at 1 a day." },
    ],
    pairings: [
      "A consistent sleep window: your body loves rhythm",
      "5 minutes of evening breathwork or journaling to wind down",
      "Seed-rich foods (flax, pumpkin) alongside your daily capsule",
    ],
    mistakes: [
      "Stopping during your period: consistency through the full cycle is the point",
      "Taking it on an empty stomach if it feels heavy: pair it with food",
      "Expecting a shift in week 1: botanicals are taken over full cycles",
      "Skipping days, then doubling up: just resume your normal 1 capsule",
      "Storing it in a steamy bathroom: keep it cool and dry",
    ],
    crossSellSlug: "skin-hair-nails",
    crossSellReason: "Glutathione and a vegan collagen builder for skin, hair and nails.",
  },

  "brain-supplement": {
    slug: "brain-supplement",
    outcome: "a daily focus routine",
    dosing:
      "Take 1 capsule daily or as directed by a healthcare professional. Many people take it with breakfast, since brahmi is traditionally taken with food.",
    roadmap: [
      { period: "Days 1–3", guidance: "Build the habit. Pair it with your first work session of the day so it becomes part of \"focus mode.\"" },
      { period: "Week 1", guidance: "Brahmi (bacopa) is gradual: published studies usually run 8–12 weeks. You're laying groundwork; don't grade it yet." },
      { period: "Weeks 2–3", guidance: "Keep your capsule with the same meal daily, and keep the habits below steady so you can tell what's working." },
      { period: "Week 4", guidance: "Compare your focus to day 1. A 60-capsule bottle is a 2-month supply at 1 a day, so keep going." },
    ],
    pairings: [
      "Do your hardest mental task in the 2 hours after your morning capsule",
      "A 10-minute daily walk",
      "Protect a consistent bedtime",
    ],
    mistakes: [
      "Taking it on an empty stomach if it feels heavy: take it with a meal",
      "Judging it at day 5: brahmi is taken over weeks, not days",
      "Inconsistent timing: same meal, every day",
      "Doubling up after missed days: just resume your normal 1 capsule",
      "Expecting any herb to make up for lost sleep",
    ],
    crossSellSlug: "power-blend",
    crossSellReason: "Safed musli, shilajit and ashwagandha for daily energy, 1 capsule a day.",
  },

  "heart-health": {
    slug: "heart-health",
    outcome: "a daily heart-health routine",
    dosing:
      "Take 1 capsule daily or as directed by a healthcare professional. Pick one meal and take it then, every day. If you take any medication, check with your healthcare provider before you start.",
    roadmap: [
      { period: "Days 1–3", guidance: "Anchor it to one meal, such as dinner, so it becomes automatic." },
      { period: "Week 1", guidance: "Arjuna is a classic plant-based botanical crafted in India and traditionally used as a daily heart-support routine: its value is in the daily habit, not a quick jolt." },
      { period: "Weeks 2–3", guidance: "Pair your capsule with the daily walk below. The habits are the plan; the capsule is one part of it." },
      { period: "Week 4", guidance: "Check in: how do your walks feel compared with day 1? A 60-capsule bottle lasts 60 days at 1 a day." },
    ],
    pairings: [
      "A 20-minute daily walk",
      "Swap one processed snack for a handful of nuts or berries",
      "A consistent sleep schedule",
    ],
    mistakes: [
      "Taking it at random times: same meal, every day",
      "Using it as a substitute for movement: it's a partner, not a replacement",
      "Skipping days: daily rhythm is how traditional heart tonics are used",
      "Doubling up after a missed dose: just resume your normal 1 capsule",
      "Not telling your doctor: always loop in your provider if you take medication",
    ],
    crossSellSlug: "immunity-booster",
    crossSellReason: "Nine botanicals for everyday immune support, 1 capsule a day.",
  },

  "immunity-booster": {
    slug: "immunity-booster",
    outcome: "an everyday immune-support routine",
    dosing:
      "Take 1 capsule daily or as directed by a healthcare professional. Most people pair it with breakfast. The 9-ingredient blend (elderberry, giloy, tulsi and more) is designed for daily use, not as an occasional extra.",
    roadmap: [
      { period: "Days 1–3", guidance: "Start the daily habit now. It belongs next to your other morning vitamins." },
      { period: "Week 1", guidance: "Your daily dose of traditional botanicals is part of your routine now. Nothing dramatic should \"happen\": that's normal." },
      { period: "Weeks 2–3", guidance: "Keep the streak through busy weeks and travel: those are the days routines slip." },
      { period: "Week 4", guidance: "One month of daily support done. A 60-capsule bottle lasts 60 days at 1 a day." },
    ],
    pairings: [
      "7+ hours of sleep",
      "A daily dose of sunlight or your vitamin D routine",
      "Hand-washing basics and plenty of water",
    ],
    mistakes: [
      "Only taking it now and then: it's a daily formula",
      "Skipping it when traveling: that's when your routine matters most",
      "Taking it on an empty stomach if it feels strong: pair it with food",
      "Doubling up after missed days: just resume your normal 1 capsule",
      "Storing it in heat and humidity: keep the herbs cool and dry",
    ],
    crossSellSlug: "heart-health",
    crossSellReason: "Arjuna bark with hawthorn, beet root and grape seed, 1 capsule a day.",
  },

  "skin-hair-nails": {
    slug: "skin-hair-nails",
    outcome: "a daily skin, hair and nails routine",
    dosing:
      "Take 1–2 capsules daily after a meal, or as directed by a healthcare professional. A full serving is 2 capsules, so a 60-capsule bottle holds 30 servings. Vitamin C is included because your body uses it to make collagen.*",
    roadmap: [
      { period: "Days 1–3", guidance: "Put the bottle next to your skincare. Inside-out and outside-in, same ritual, same minute." },
      { period: "Week 1", guidance: "Skin renews over several weeks and hair grows about 1 cm a month: you're investing in the next cycle, not tonight's mirror." },
      { period: "Weeks 2–3", guidance: "Keep the routine steady. Many people watch their nails first, since they grow fastest." },
      { period: "Week 4", guidance: "Compare skin, hair and nails to your day-1 photo (take one!). At 2 capsules a day a bottle lasts 30 days; at 1 a day, 60." },
    ],
    pairings: [
      "A big glass of water with every serving",
      "SPF every morning",
      "Protein at every meal: hair and nails are built from it",
    ],
    mistakes: [
      "Expecting visible change in week 1: skin and hair work in monthly cycles",
      "Skipping days: it's a daily habit",
      "Taking it on an empty stomach: the label says after a meal",
      "Doubling up after missed days: just resume your normal serving (no more than 2 capsules a day)",
      "Stopping at day 30 without checking your photo",
    ],
    crossSellSlug: "hormone-balance",
    crossSellReason: "Shatavari 300 mg and ashwagandha 150 mg for women's wellness.",
  },
};

/** Direct "write a review" link for a product's Amazon listing. */
export function amazonReviewUrl(asin: string): string {
  return `https://www.amazon.com/review/create-review?asin=${asin}`;
}
