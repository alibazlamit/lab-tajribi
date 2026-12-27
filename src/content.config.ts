import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every field is lenient on purpose: nothing typed into the editor should be able to break the build.
const galleryItem = z.object({
  image: z.string().nullish(),
  caption: z.string().nullish(),
  group: z.string().nullish(),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string().default('Untitled'),
    year: z.coerce.string().nullish(),
    categories: z.array(z.string()).nullish(),
    cover: z.string().nullish(),
    summary: z.string().nullish(),
    details: z.array(z.object({ label: z.string().nullish(), value: z.string().nullish() })).nullish(),
    gallery: z.array(galleryItem).nullish(),
    videos: z.array(z.string()).nullish(),
    published: z.boolean().nullish(),
    pinned: z.boolean().nullish(),
    order: z.coerce.number().nullish(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string().default(''),
    gallery: z.array(galleryItem).nullish(),
    videos: z.array(z.string()).nullish(),
  }),
});

export const collections = { projects, pages };
