import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { personalSchema, projectSchema, takingInSchema } from './lib/schemas';
import type { SectionId } from './site';

// Tests point CONTENT_DIR at made-up entries. Files starting with "_" are templates.
const entries = (id: SectionId) =>
  glob({ base: `${process.env.CONTENT_DIR ?? './src/content'}/${id}`, pattern: '**/[^_]*.md' });

export const collections = {
  projects: defineCollection({ loader: entries('projects'), schema: projectSchema }),
  personal: defineCollection({
    loader: entries('personal'),
    schema: ({ image }) => personalSchema(image),
  }),
  'taking-in': defineCollection({ loader: entries('taking-in'), schema: takingInSchema }),
};
