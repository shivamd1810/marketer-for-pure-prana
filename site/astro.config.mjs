// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

// Pages that carry <meta name="robots" content="noindex"> stay out of the
// sitemap too: post-purchase plan pages (reached from the bottle QR code),
// the email thank-you page and the 404 page.
const NOINDEX_PATHS = [
  '/free-wellnessplan/',
  '/wellness-guide/thank-you/',
  '/daily-glow-ritual/thank-you/',
  '/manage-subscription/',
  '/r/',
  '/404',
];

// https://astro.build/config
export default defineConfig({
  site: 'https://gopureprana.com',
  output: 'static',

  build: {
    assets: '_assets',
  },

  compressHTML: true,
  integrations: [
    sitemap({
      filter: (page) => !NOINDEX_PATHS.some((p) => new URL(page).pathname.startsWith(p)),
      lastmod: new Date(),
    }),
  ],
});
