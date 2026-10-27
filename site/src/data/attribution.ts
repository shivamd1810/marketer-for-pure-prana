// Amazon Attribution tags for every link from gopureprana.com to Amazon.
//
// Why: Amazon Attribution is free for Brand Registry sellers and reports
// clicks, detail-page views, add-to-carts and sales from off-Amazon traffic.
// Sales it attributes also qualify for the Brand Referral Bonus (on average
// about 10% of the attributed sale back as a referral-fee credit) once the
// brand is enrolled in the program.
//
// HOW TO FILL THIS IN (Shivam):
// 1. In Amazon Attribution (advertising.amazon.com > Measurement & Reporting
//    > Amazon Attribution) or Seller Central > Brand Referral Bonus, create
//    one tag per ASIN with publisher/channel "gopureprana.com" (website).
// 2. Amazon gives a URL like
//    https://www.amazon.com/dp/B0DZ23LJGJ?maas=maas_adg_XXXX&ref_=aa_maas&tag=maas
// 3. Paste everything AFTER the "?" as the value for that ASIN below,
//    replacing the "maas=ATTRIBUTION_TAG_<ASIN>" placeholder.
// 4. Rebuild. The build log warns while any placeholder is left.
//
// Tags found in the older PurePrana/pure-prana-website repo (lib/products.ts,
// Jan 2026). They may still be live; check each one in the Attribution
// console before reusing it, or create fresh ones for this site:
//   B0DZ23LJGJ maas=maas_adg_84A44F397FEA8C72D117122508FB7E23_afap_abs&ref_=aa_maas&tag=maas
//   B0CWS4NCCF maas=maas_adg_5A8C87AD130CE1AA2FA46560E3E26154_afap_abs&ref_=aa_maas&tag=maas
//   B0G3P9BXHK maas=maas_adg_92BD83EF5E1E72462C33FCA02B1F319C_afap_abs&ref_=aa_maas&tag=maas
//   B0G3KFMQ42 maas=maas_adg_367A0A2862355C9133CF739634DE3E2F_afap_abs&ref_=aa_maas&tag=maas
//   B0G3KPT191 maas=maas_adg_B7CBE5D63DDC64720D984B1F2490A59F_afap_abs&ref_=aa_maas&tag=maas
//   B0G3KDYKY4 maas=maas_adg_780E8627089B3C74D1C530B4C8CD5846_afap_abs&ref_=aa_maas&tag=maas

export const ATTRIBUTION_TAGS: Record<string, string> = {
  B0DZ23LJGJ: "maas=ATTRIBUTION_TAG_B0DZ23LJGJ", // Hormonal Balance (Shatavari)
  B0CWS4NCCF: "maas=ATTRIBUTION_TAG_B0CWS4NCCF", // Power Blend (Safed Musli)
  B0G3P9BXHK: "maas=ATTRIBUTION_TAG_B0G3P9BXHK", // Bacopa (Brahmi) & Ashwagandha
  B0G3KFMQ42: "maas=ATTRIBUTION_TAG_B0G3KFMQ42", // Arjuna & Hawthorn
  B0G3KPT191: "maas=ATTRIBUTION_TAG_B0G3KPT191", // Elderberry & Giloy
  B0G3KDYKY4: "maas=ATTRIBUTION_TAG_B0G3KDYKY4", // Glutathione & Vegan Collagen Builder
  // Not on the site yet (Amazon edit on HOLD); create the tag when the page is added.
  B0G3KJRZKL: "maas=ATTRIBUTION_TAG_B0G3KJRZKL", // Boswellia & Turmeric
};

// Tag for the Pure Prana Brand Store on Amazon (linked from /about/).
export const STORE_ATTRIBUTION_TAG = "maas=ATTRIBUTION_TAG_STORE";

const PLACEHOLDER = /maas=ATTRIBUTION_TAG_/;

/** Amazon detail-page link for an ASIN, carrying its Attribution tag. */
export function amazonLink(asin: string): string {
  const query = ATTRIBUTION_TAGS[asin];
  const base = `https://www.amazon.com/dp/${asin}`;
  return query ? `${base}?${query}` : base;
}

/** Brand Store link carrying its Attribution tag. */
export function amazonStoreLink(storeUrl: string): string {
  return `${storeUrl}?${STORE_ATTRIBUTION_TAG}`;
}

/** ASINs (and "STORE") whose tag is still the placeholder. */
export function missingAttributionTags(): string[] {
  const missing = Object.entries(ATTRIBUTION_TAGS)
    .filter(([, q]) => PLACEHOLDER.test(q))
    .map(([asin]) => asin);
  if (PLACEHOLDER.test(STORE_ATTRIBUTION_TAG)) missing.push("STORE");
  return missing;
}

const missing = missingAttributionTags();
if (missing.length > 0 && import.meta.env.PROD) {
  console.warn(
    `[attribution] ${missing.length} Amazon Attribution tag(s) still use the placeholder: ${missing.join(", ")}. ` +
      "Fill them in src/data/attribution.ts before deploying, or Amazon will not credit these clicks.",
  );
}
