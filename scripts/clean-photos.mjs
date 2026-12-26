// "npm run photos": takes the location out of photos in src/content and shrinks very large ones.
import { realpathSync } from 'node:fs';
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import exifr from 'exifr';
import sharp from 'sharp';

const LONGEST = 2400;
const CLEANABLE = /\.(jpe?g|png|webp)$/i;
// Picture types the site should not use. Each has to be saved as a JPG first.
export const UNWANTED = /\.(heic|heif|jfif|jpe|dng|jxl|bmp|mpo)$/i;
export const PICTURE = /\.(jpe?g|png|webp|tiff?|avif|gif|heic|heif|jfif|jpe|dng|jxl|bmp|mpo)$/i;

/**
 * Every picture in a folder and the folders inside it, as sorted paths from `root` with "/".
 * A folder that does not exist has none.
 * @param {string} root
 * @param {string} folder
 * @returns {Promise<string[]>}
 */
export async function filesIn(root, folder) {
  const items = await readdir(join(root, folder), { withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const found = await Promise.all(
    items.map((item) => {
      const path = `${folder}/${item.name}`;
      return item.isDirectory() ? filesIn(root, path) : [path];
    }),
  );
  return found.flat().sort();
}

/**
 * Whether a picture records where it was taken, in its EXIF or XMP details.
 * No single reader sees both in every file type, so several are asked.
 * @param {Buffer} bytes
 */
export async function hasLocation(bytes) {
  const gps = (/** @type {Buffer} */ data) => exifr.gps(data).catch(() => undefined);
  // exifr reads JPG and HEIC itself, but not WebP or AVIF.
  if (await gps(bytes)) return true;
  if (/GPS(Dest)?(Latitude|Longitude)/.test(bytes.toString('latin1'))) return true;

  const details = await sharp(bytes).metadata().catch(() => undefined);
  // Compressed XMP, as in PNG, is only readable once unpacked.
  if (/GPS(Dest)?(Latitude|Longitude)/.test(details?.xmp?.toString() ?? '')) return true;
  const exif = details?.exif;
  if (!exif) return false;
  const start = exif.toString('latin1', 0, 4) === 'Exif' ? 6 : 0;
  return Boolean(await gps(exif.subarray(start)));
}

/**
 * sharp counts the frames of a WebP but not of a PNG, which marks animation with "acTL".
 * @param {Buffer} bytes
 */
function isAnimatedPng(bytes) {
  // Each chunk is a length, a four-letter name, the data, and a checksum.
  for (let at = 8; at + 8 <= bytes.length; at += 12 + bytes.readUInt32BE(at)) {
    const name = bytes.toString('latin1', at + 4, at + 8);
    if (name === 'acTL') return true;
    if (name === 'IDAT') return false;
  }
  return false;
}

/**
 * Turns a photo upright, limits its long side to 2400px, and saves it in place
 * without hidden details. If anything goes wrong the photo is left as it was.
 * @param {string} path
 */
export async function cleanPhoto(path) {
  // Read first, so that the file is not held open when it is replaced.
  const bytes = await readFile(path);
  const image = sharp(bytes);
  const { format, pages = 1 } = await image.metadata();
  if (pages > 1 || (format === 'png' && isAnimatedPng(bytes))) {
    throw new Error(
      'it is animated, and cleaning would keep only one frame: in the app that made it, ' +
        'save it 2400px or smaller with no location, or use a still picture',
    );
  }

  image.autoOrient().resize({ width: LONGEST, height: LONGEST, fit: 'inside', withoutEnlargement: true });
  if (format === 'jpeg') image.jpeg({ quality: 90 });
  if (format === 'webp') image.webp({ quality: 90 });
  const cleaned = await image.toBuffer();

  const unfinished = `${path}.unfinished`;
  try {
    await writeFile(unfinished, cleaned);
    await rename(unfinished, path);
  } finally {
    await rm(unfinished, { force: true });
  }
}

/**
 * Cleans the photos in src/content that need it.
 * @param {string} root
 * @returns {Promise<{ changed: string[], problems: string[] }>}
 */
export async function cleanContent(root) {
  /** @type {string[]} */
  const changed = [];
  /** @type {string[]} */
  const problems = [];

  for (const path of await filesIn(root, 'src/content')) {
    if (!PICTURE.test(path)) continue;
    if (UNWANTED.test(path)) {
      problems.push(`${path} is a type of picture this cannot clean. Save it as a JPG instead.`);
      continue;
    }
    try {
      const file = join(root, path);
      const bytes = await readFile(file);
      if (!CLEANABLE.test(path)) {
        if (await hasLocation(bytes)) {
          problems.push(`${path} has a location saved in it. Save it as a JPG, then run this again.`);
        }
        continue;
      }
      const { autoOrient } = await sharp(bytes).metadata();
      const tooLarge = Math.max(autoOrient.width, autoOrient.height) > LONGEST;
      if (!tooLarge && !(await hasLocation(bytes))) continue;
      await cleanPhoto(file);
      changed.push(path);
    } catch (error) {
      const reason = error instanceof Error ? error.message.trim().split('\n')[0] : error;
      problems.push(`${path} could not be cleaned and was left as it was (${reason}).`);
    }
  }
  return { changed, problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { changed, problems } = await cleanContent(process.cwd());
  for (const path of changed) console.log(`Changed ${path}`);
  for (const problem of problems) console.error(problem);
  if (!changed.length && !problems.length) {
    console.log('Nothing to change: no photo in src/content has a location or is larger than 2400px.');
  }
  if (problems.length) process.exitCode = 1;
}
