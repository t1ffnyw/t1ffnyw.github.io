import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const WIDEST = 1200;

type Image = { properties?: Record<string, unknown> };
type Context = { fileURL?: URL; setProperty(node: never, key: string, value: unknown): void };

/**
 * A Markdown plugin. Astro converts the photos in a write-up but keeps their full size,
 * so a photo straight from a phone is given a smaller width first.
 */
export const capPhotoWidth = {
  name: 'cap-photo-width',
  element: {
    filter: ['img'],
    async visit(node: Image, context: Context) {
      const src = node.properties?.src;
      // Only files that sit beside the entry: not web addresses, not the public folder.
      if (typeof src !== 'string' || !context.fileURL || /^(\/|[a-z][a-z+.-]*:)/i.test(src)) return;
      const photo = await sharp(fileURLToPath(new URL(src, context.fileURL))).metadata();
      if (photo.autoOrient.width > WIDEST) context.setProperty(node as never, 'width', WIDEST);
    },
  },
};
