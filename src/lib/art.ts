import type { ImageMetadata } from 'astro';
import type { SectionId } from '../site';

const art = import.meta.glob<ImageMetadata>('/src/assets/art/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });
// Placeholder art that stays on this computer (ignored by git).
const local = import.meta.glob<ImageMetadata>('/src/assets/local/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });

const byName = (files: Record<string, ImageMetadata>) =>
  Object.fromEntries(
    Object.entries(files).map(([path, image]) => [path.replace(/^.*\/|\.[^.]+$/g, ''), image]),
  );

const images: Record<string, ImageMetadata | undefined> = { ...byName(local), ...byName(art) };

export function getArt(slot: 'hero' | SectionId): ImageMetadata | undefined {
  return images[slot];
}
