import type { ImageMetadata } from 'astro';
import type { SectionId } from '../site';

const art = import.meta.glob<ImageMetadata>('/src/assets/art/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, import: 'default' });
// Placeholder art that stays on this computer (ignored by git).
const local = import.meta.glob<ImageMetadata>('/src/assets/local/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, import: 'default' });

/** The file named `slot`, whatever its extension. One in `art` wins over one in `local`. */
export function pickArt<T>(slot: string, art: Record<string, T>, local: Record<string, T>): T | undefined {
  const find = (files: Record<string, T>) =>
    Object.entries(files).find(([path]) => path.replace(/^.*\/|\.[^.]+$/g, '') === slot)?.[1];
  return find(art) ?? find(local);
}

export function getArt(slot: 'hero' | SectionId): ImageMetadata | undefined {
  return pickArt(slot, art, local);
}
