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
    "Pure Prana is an Ayurvedic herbal supplement brand of Himalayan Farms LLC, a Washington company based in Spokane. Its capsules are made in India and sold in the United States on Amazon.",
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
    a: "Pure Prana sells only on Amazon in the United States. Each product page on this site links to its Amazon listing, which is sold by Himalayan Farms LLC and shipped by Amazon.",
  },
  {
    q: "Are Pure Prana capsules vegan?",
    a: "Yes. Every Pure Prana product uses a vegetable capsule. Each product page lists the capsule material and any other ingredients from the label.",
  },
  {
    q: "How do I take Pure Prana supplements?",
    a: "Most Pure Prana formulas are one capsule a day. Glutathione & Vegan Collagen Builder is 1-2 capsules a day after a meal (a full serving is 2 capsules). Always follow the directions on your bottle, and ask your doctor first if you are pregnant, nursing or taking medication.",
  },
];
