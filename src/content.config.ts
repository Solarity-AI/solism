import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const codex = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/codex' }),
  schema: z.object({
    number: z.number().int().min(1).max(8),
    title: z.string(),
    description: z.string(),
    question: z.string(),
  }),
});

export const collections = { codex };
