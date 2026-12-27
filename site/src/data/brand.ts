// Brand entity facts, used by the About page, the home FAQ, JSON-LD and
// llms.txt. Keep these plain and checkable: answer engines quote them.

export const SITE_URL = "https://gopureprana.com";

export const brand = {
  name: "Pure Prana",
  legalName: "Himalayan Farms LLC",
  dba: "Pure Prana",
  location: { locality: "Spokane", region: "WA", country: "US" },
  // Published on the site since launch; confirm the mailbox is monitored.
  email: "hello@gopureprana.com",
  madeIn: "India",
  salesChannel: "Amazon US",
  amazonStoreUrl:
    "https://www.amazon.com/stores/PurePrana/page/0B8AA7F9-5A5A-4D93-9D0A-04CE90C18D0D",
  description:
    "Pure Prana is a plant-based botanical supplement brand of Himalayan Farms LLC, a Washington company based in Spokane. Its vegan capsules are crafted in India from concentrated plant extracts and offered in the United States on Amazon, plus three direct Ritual Boxes on gopureprana.com/rituals/.",
};

export const FDA_DISCLAIMER =
  "These statements have not been evaluated by the Food and Drug Administration. These products are not intended to diagnose, treat, cure, or prevent any disease.";

export const brandFaq = [
  {
    q: "Who makes Pure Prana supplements?",
    a: "Pure Prana is a brand of Himalayan Farms LLC (DBA Pure Prana), based in Spokane, Washington. The capsules are made for Pure Prana by contract manufacturers in India.",
  },
  {
    q: "Where are Pure Prana supplements made?",
    a: "In India. Every Pure Prana product is made in India and imported finished and sealed.",
  },
  {
    q: "Where can I buy Pure Prana?",
    a: "Single bottles are sold on Amazon in the United States (sold by Himalayan Farms LLC and shipped by Amazon). Our three direct Ritual Boxes — Balance, Glow & Calm, Vegan Beauty & Daily Defense, and Calm Focus & Daily Longevity — are offered direct at gopureprana.com/rituals/.",
  },
  {
    q: "Are Pure Prana formulas 100% plant-based?",
    a: "Yes. Every Pure Prana formula uses 100% plant-only botanical extracts in vegetable capsules — zero gelatin, zero bovine or marine collagen, and zero mineral or metal blends.",
  },
  {
    q: "How do I take Pure Prana supplements?",
    a: "Most Pure Prana formulas are one capsule a day. Glutathione & Vegan Collagen Builder is 1-2 capsules a day after a meal (a full serving is 2 capsules). Always follow the directions on your bottle, and ask your doctor first if you are pregnant, nursing or taking medication.",
  },
];
