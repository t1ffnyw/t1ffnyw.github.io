// "npm run check:launch": lists what still has to be done before the site is published.
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { parse } from 'yaml';
import { SECTIONS } from '../src/site.ts';
import { filesIn, hasLocation, PICTURE, UNWANTED } from './clean-photos.mjs';

// The same extensions, in the same letter case, as src/lib/art.ts.
const ARTWORK = /\.(jpg|jpeg|png|webp|JPG|JPEG|PNG|WEBP)$/;

/**
 * @param {string} root
 * @param {string} path
 */
const textOf = (root, path) =>
  readFile(join(root, path), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });

/**
 * Reads the fields the way Astro does.
 * @param {string} text
 */
function fieldsOf(text) {
  const block = /(?:^\uFEFF?|^\s*\n)---([\s\S]*?\n)---/.exec(text)?.[1] ?? '';
  return parse(block, { schema: 'core', customTags: ['timestamp'], merge: true }) ?? {};
}

/**
 * The pictures an entry shows: its photo, and those in its write-up.
 * Ones beside the site's files are given as paths from the root; web addresses stay as they are.
 * @param {string} path
 * @param {unknown} photo
 * @param {string} text
 */
function picturesOf(path, photo, text) {
  const writeUp = text
    .replace(/(?:^\uFEFF?|^\s*\n)---[\s\S]*?\n---/, '')
    // Comments and code examples show nothing.
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1.*$/gm, '')
    .replace(/(`+)[\s\S]*?\1/g, '');

  const address = /<[^>\n]*>|(?:[^\s()]|\([^\s()]*\))+/.source;
  const defined = new Map(
    [...writeUp.matchAll(new RegExp(`^ {0,3}\\[([^\\]]+)\\]:\\s*(${address})`, 'gm'))].map(
      (match) => [match[1].toLowerCase(), match[2]],
    ),
  );
  const sources = [
    // ![description](address)
    ...[...writeUp.matchAll(new RegExp(`!\\[[^\\]]*\\]\\(\\s*(${address})`, 'g'))].map((m) => m[1]),
    // ![description][name], with the address further down
    ...[...writeUp.matchAll(/!\[([^\]]*)\](?:\[([^\]]*)\])?(?!\()/g)].map((m) =>
      defined.get((m[2] || m[1]).toLowerCase()),
    ),
    ...[...writeUp.matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]),
  ].flatMap((source) => (source ? [decoded(source.replace(/^<|>$/g, ''))] : []));
  if (typeof photo === 'string') sources.push(photo);

  return sources.map((source) => {
    if (/^([a-z][a-z+.-]*:|\/\/)/i.test(source)) return source;
    const file = source.replace(/[?#].*$/, '');
    return file.startsWith('/') ? `public${file}` : posix.join(posix.dirname(path), file);
  });
}

/** @param {string} address */
function decoded(address) {
  try {
    return decodeURI(address);
  } catch {
    return address;
  }
}

/** @param {string} root */
async function entryProblems(root) {
  /** @type {string[]} */
  const problems = [];
  /** @type {string[]} */
  const pictures = [];
  for (const { id, title } of SECTIONS) {
    let published = 0;
    for (const path of await filesIn(root, `src/content/${id}`)) {
      if (!path.endsWith('.md') || basename(path).startsWith('_')) continue;
      const text = await textOf(root, path);
      let fields;
      try {
        fields = fieldsOf(text);
      } catch {
        problems.push(`${path} has fields that cannot be read. Check the lines between the "---" marks.`);
        continue;
      }
      if (fields.draft === true) continue;
      published += 1;
      if (text.includes('[YOU')) problems.push(`${path} still has "[YOU" placeholder text.`);
      pictures.push(...picturesOf(path, fields.photo, text));
    }
    if (published < 2) {
      const entries = published === 1 ? 'entry' : 'entries';
      problems.push(`${title} has ${published} published ${entries}; it needs at least two.`);
    }
  }
  if ((await textOf(root, 'src/site.ts')).includes('[YOU')) {
    problems.push('src/site.ts still has "[YOU" placeholder text.');
  }
  return { problems, pictures };
}

/** @param {string} root */
async function artworkProblems(root) {
  /** @type {string[]} */
  const problems = [];
  const files = (await filesIn(root, 'src/assets/art')).filter((path) => ARTWORK.test(path));

  for (const slot of ['hero', ...SECTIONS.map(({ id }) => id)]) {
    // Directly in the folder: the site does not look in folders inside it.
    const found = files.some(
      (path) => path.replace(ARTWORK, '') === `src/assets/art/${slot}`,
    );
    if (!found) {
      problems.push(
        `No approved ${slot} artwork yet: add an image named "${slot}" (jpg, jpeg, png, or webp) to src/assets/art.`,
      );
    }
  }

  return { problems, files };
}

/**
 * @param {string} root
 * @param {string[]} published every picture the site would show
 */
async function creditProblems(root, published) {
  /** @type {string[]} */
  const problems = [];
  const credits = await textOf(root, 'IMAGE-CREDITS.md');
  for (const path of new Set(published)) {
    const file = basename(path.replace(/[?#].*$/, ''));
    const name = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // The whole name, so that "old-hero.jpg" is no credit for "hero.jpg".
    if (!new RegExp(`(?<![\\w.-])${name}(?![\\w-]|\\.\\w)`).test(credits)) {
      problems.push(`${path} has no credit line: add ${file} to IMAGE-CREDITS.md.`);
    }
  }
  return problems;
}

/**
 * Every picture that would be uploaded, drafts' included.
 * @param {string} root
 */
async function pictureProblems(root) {
  /** @type {string[]} */
  const problems = [];
  const folders = ['src/content', 'src/assets/art', 'public'];
  const paths = (await Promise.all(folders.map((folder) => filesIn(root, folder)))).flat();

  for (const path of paths.filter((path) => PICTURE.test(path))) {
    const bytes = await readFile(join(root, path));
    const located = await hasLocation(bytes);
    if (UNWANTED.test(path)) {
      const what = /\.(heic|heif)$/i.test(path)
        ? 'a HEIC photo, which browsers cannot show'
        : 'a type of picture the site should not use';
      const also = located ? ' It also has a location saved in it.' : '';
      problems.push(`${path} is ${what}. Save it as a JPG instead.${also}`);
    } else if (located) {
      let fix = 'Run "npm run photos" to remove it.';
      if (!/\.(jpe?g|png|webp)$/i.test(path)) {
        fix = 'Save it as a JPG, then remove the location.';
      } else if (!path.startsWith('src/content/')) {
        fix = 'Move it into src/content/personal, run "npm run photos", then move it back.';
      }
      problems.push(`${path} has a location saved in it. ${fix}`);
    } else if (!(await sharp(bytes).metadata().catch(() => undefined))) {
      problems.push(`${path} could not be read, so it may not be a real picture. Replace or remove it.`);
    }
  }
  return problems;
}

/**
 * One plain sentence for each problem; an empty list when the site is ready.
 * @param {string} root
 * @returns {Promise<string[]>}
 */
export async function findProblems(root) {
  const entries = await entryProblems(root);
  const artwork = await artworkProblems(root);
  const shared = (await filesIn(root, 'public')).filter((path) => PICTURE.test(path));
  return [
    ...entries.problems,
    ...artwork.problems,
    ...(await creditProblems(root, [...artwork.files, ...entries.pictures, ...shared])),
    ...(await pictureProblems(root)),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const problems = await findProblems(process.cwd());
  if (problems.length) {
    console.log(`Not ready to launch (${problems.length} to fix):`);
    for (const problem of problems) console.log(`- ${problem}`);
    process.exitCode = 1;
  } else {
    console.log('Ready to launch.');
  }
}
