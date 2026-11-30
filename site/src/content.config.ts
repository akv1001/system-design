import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** One MDX file per problem. Its id (the file name) is also its URL and its notes file name. */
const problems = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/problems' }),
  schema: z.object({
    number: z.number().int().positive(),
    title: z.string(),
    /** The write-up's own opening line, shown under the title. */
    lede: z.string(),
    /** One line for the home page and search results. */
    summary: z.string(),
    /** The name in the write-up's byline, shown under the lede. Its date and @-mention stay off the page. */
    author: z.string().optional(),
  }),
});

export const collections = { problems };
