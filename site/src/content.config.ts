import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishDate: z.string(),
    // Date of the last substantive edit (YYYY-MM-DD). Shown on the page and
    // used as dateModified in the Article schema.
    updatedDate: z.string().optional(),
    author: z.string().default('Pure Prana Team'),
    keywords: z.array(z.string()),
    relatedProducts: z.array(z.string()),
    // Short, answer-first summary shown above the article body.
    summary: z.string().optional(),
    // Visible Q&A block at the end of the post (also emitted as FAQPage JSON-LD).
    faq: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
    // Linked references shown under the article. Only primary sources
    // (PubMed / PMC / NIH ODS / NCCIH) with URLs that were checked to resolve.
    sources: z
      .array(z.object({ title: z.string(), url: z.string().url() }))
      .optional(),
  }),
});

export const collections = { blog };
