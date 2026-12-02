import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const intro = { title: z.string(), summary: z.string(), sample: z.boolean().default(false) };

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '{en,cn}/*.md' }),
  schema: z.object({
    ...intro, path: slug, date: z.coerce.date(), topic: z.string(),
    tone: z.enum(['rose', 'mint', 'mauve']).default('rose'),
  }),
});

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '{en,cn}/*.md' }),
  schema: z.object({
    ...intro, order: z.number().int().positive(), category: z.string(),
    technologies: z.array(z.string()), repository: z.httpUrl(),
  }),
});

const cv = defineCollection({
  loader: glob({ base: './src/content/cv', pattern: '{en,cn}/profile.json' }),
  schema: z.object({
    name: z.string(), headline: z.string(), summary: z.string(), sample: z.boolean(),
    skills: z.array(z.object({ label: z.string(), items: z.array(z.string()) })),
    entries: z.array(z.object({ title: z.string(), detail: z.string(), period: z.string().optional() })),
  }),
});

export const collections = { posts, projects, cv };
