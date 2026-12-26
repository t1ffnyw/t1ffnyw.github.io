import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const link = z.url({ protocol: /^https?$/ });

const entry = z.object({
  title: text,
  note: text,
  // A key left empty arrives as null, which would otherwise become 1970.
  added: z.preprocess((value) => value ?? undefined, z.coerce.date()),
  draft: z.boolean().default(false),
});

export const projectSchema = entry
  .extend({ code: link.optional(), live: link.optional() })
  .refine((project) => project.code || project.live, {
    message: 'Add a "code" or "live" link',
    path: ['code'],
  });

export const personalSchema = <Image extends z.ZodType>(image: () => Image) =>
  entry
    .extend({
      kind: z.enum(['made', 'recipe', 'café', 'food', 'favorite', 'fun']),
      photo: image().optional(),
      photoDescription: text.optional(),
      // false keeps the photo on the main page only.
      photoOnPage: z.boolean().default(true),
    })
    .refine((item) => !item.photo || item.photoDescription, {
      message: 'Add a "photoDescription" for the photo',
      path: ['photoDescription'],
    });

export const takingInSchema = entry.extend({
  kind: z.enum(['book', 'video', 'article', 'podcast', 'music', 'other']),
  by: text.optional(),
  link: link.optional(),
});
