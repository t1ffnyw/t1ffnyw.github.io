import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import exifr from 'exifr';
import sharp, { type Sharp } from 'sharp';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { findProblems } from '../../scripts/check-launch.mjs';
import { cleanContent, cleanPhoto, hasLocation } from '../../scripts/clean-photos.mjs';

const location = {
  IFD3: {
    GPSLatitudeRef: 'N',
    GPSLatitude: '39/1 19/1 0/1',
    GPSLongitudeRef: 'W',
    GPSLongitude: '76/1 37/1 0/1',
  },
};
const xmp =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
  '<rdf:Description rdf:about="" xmlns:exif="http://ns.adobe.com/exif/1.0/" ' +
  'exif:GPSLatitude="39,19.0N" exif:GPSLongitude="76,37.0W"/></rdf:RDF></x:xmpmeta>';

const blank = (width = 60, height = 40) =>
  sharp({ create: { width, height, channels: 3, background: '#ccc' } });

let tmp: string;
let ready: string;
/** Test pictures, made once and copied where they are needed. */
const picture: Record<string, string> = {};
let copies = 0;

const fresh = async () => {
  const dir = join(tmp, `site-${copies++}`);
  await cp(ready, dir, { recursive: true });
  return dir;
};

async function put(root: string, path: string, data: string | Buffer) {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), data);
}

const place = async (root: string, path: string, name: string) =>
  put(root, path, await readFile(picture[name]));

const entry = (extra = '', body = '') =>
  `---\ntitle: An entry\nnote: A note\nadded: 2026-12-25\n${extra}---\n${body}`;

const report = async (root: string) => (await findProblems(root)).join('\n');

beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), 'launch-'));
  const make = async (name: string, image: Sharp) => {
    picture[name] = join(tmp, name);
    await image.toFile(picture[name]);
  };
  await make('plain.jpg', blank().jpeg());
  await make('plain.png', blank().png());
  await make('gps.jpg', blank().withExif(location).jpeg());
  await make('gps.png', blank().withExif(location).png());
  await make('gps.webp', blank().withExif(location).webp());
  await make('xmp.jpg', blank().withXmp(xmp).jpeg());
  await make('xmp.png', blank().withXmp(xmp).png());
  await make('xmp.webp', blank().withXmp(xmp).webp());
  await make(
    'sideways.jpg',
    blank(3000, 2000).withMetadata({ orientation: 6 }).withExif(location).jpeg(),
  );
  await make('wide.jpg', blank(3000, 1000).jpeg());

  ready = join(tmp, 'ready');
  for (const section of ['projects', 'personal', 'taking-in']) {
    await put(ready, `src/content/${section}/one.md`, entry());
    await put(ready, `src/content/${section}/two.md`, entry('draft: false\n'));
    await put(ready, `src/content/${section}/_template.md`, entry('', '[YOU: write]'));
  }
  await rm(join(ready, 'src/content/projects/two.md'));
  await put(ready, 'src/content/projects/pomodoro-cafe.md', entry());
  await place(ready, 'src/content/personal/cafe.jpg', 'plain.jpg');
  await place(ready, 'src/assets/art/hero.jpg', 'plain.jpg');
  for (const slot of ['projects', 'personal', 'taking-in']) {
    await place(ready, `src/assets/art/${slot}.png`, 'plain.png');
  }
  await put(ready, 'public/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  await put(
    ready,
    'IMAGE-CREDITS.md',
    '| File | What |\n| --- | --- |\n| hero.jpg | a |\n| projects.png | b |\n| personal.png | c |\n| taking-in.png | d |\n',
  );
});

afterAll(() => rm(tmp, { recursive: true, force: true }));

describe('findProblems', () => {
  test('a ready site has no problems', async () => expect(await findProblems(ready)).toEqual([]));

  test.each<[string, RegExp, (root: string) => Promise<unknown>]>([
    ['a photo with a location', /cafe\.jpg.*location.*npm run photos/,
      (root) => place(root, 'src/content/personal/cafe.jpg', 'gps.jpg')],
    ['a .heic photo', /cafe\.heic.*JPG/,
      (root) => put(root, 'src/content/personal/cafe.heic', 'not really a photo')],
    ['"[YOU" in a published entry', /pomodoro-cafe\.md.*\[YOU/,
      (root) => put(root, 'src/content/projects/pomodoro-cafe.md', entry('', '[YOU: the story]'))],
    ['one published entry in a section', /Personal.*at least two/,
      (root) => put(root, 'src/content/personal/two.md', entry('draft: true\n'))],
    ['missing approved artwork', /hero.*src\/assets\/art/,
      (root) => rm(join(root, 'src/assets/art/hero.jpg'))],
    ['artwork with no credit line', /hero\.jpg.*IMAGE-CREDITS/,
      (root) => put(root, 'IMAGE-CREDITS.md', 'old-hero.jpg hero.jpg.bak projects.png personal.png taking-in.png')],
  ])('reports %s', async (_name, message, breakIt) => {
    const root = await fresh();
    await breakIt(root);
    expect(await report(root)).toMatch(message);
  });

  test.each([
    ['src/content/personal/draft.JPG', 'gps.jpg'],
    ['src/content/personal/draft.png', 'gps.png'],
    ['src/content/personal/draft.webp', 'gps.webp'],
    ['src/content/personal/draft-xmp.jpg', 'xmp.jpg'],
    ['src/content/personal/draft-xmp.png', 'xmp.png'],
    ['src/content/personal/draft-xmp.WEBP', 'xmp.webp'],
  ])('finds the location in %s, even for a draft', async (path, name) => {
    const root = await fresh();
    await put(root, 'src/content/personal/draft.md', entry('draft: true\n'));
    await place(root, path, name);
    const problems = await findProblems(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(path);
    expect(problems[0]).toMatch(/location.*npm run photos/);
  });

  test.each(['src/assets/art/extra.jpg', 'public/share.jpg'])(
    'finds a location in %s and does not claim "npm run photos" reaches it',
    async (path) => {
      const root = await fresh();
      await place(root, path, 'gps.jpg');
      const found = (await findProblems(root)).find((p) => p.includes('location'));
      expect(found).toContain(path);
      expect(found).toMatch(/into src\/content.*npm run photos.*back/);
    },
  );

  test('reports an uppercase .HEIC photo', async () => {
    const root = await fresh();
    await put(root, 'src/content/personal/IMG_1.HEIC', 'x');
    expect(await report(root)).toMatch(/IMG_1\.HEIC.*JPG/);
  });

  test('reports a picture it cannot read', async () => {
    const root = await fresh();
    await put(root, 'public/broken.jpg', 'not a picture');
    expect(await report(root)).toMatch(/public\/broken\.jpg.*could not be read/);
  });

  test('"draft" is read as YAML, with Windows line endings', async () => {
    const root = await fresh();
    await put(root, 'src/content/projects/later.md',
      entry('draft: True # not yet\n', '[YOU: later]').replaceAll('\n', '\r\n'));
    expect(await findProblems(root)).toEqual([]);
    await put(root, 'src/content/projects/later.md',
      entry('', 'draft: true\n[YOU: now]').replaceAll('\n', '\r\n'));
    expect(await report(root)).toMatch(/later\.md.*\[YOU/);
  });

  test('reports fields that cannot be read, naming the file', async () => {
    const root = await fresh();
    await put(root, 'src/content/projects/bad.md', entry('title: Dune: Part Two\n'));
    expect(await report(root)).toMatch(/bad\.md.*cannot be read/);
  });

  test('reports placeholder text in src/site.ts', async () => {
    const root = await fresh();
    await put(root, 'src/site.ts', "export const site = { description: '[YOU: describe]' };");
    expect(await report(root)).toMatch(/src\/site\.ts.*\[YOU/);
  });

  test('pictures that stay on this computer do not count as artwork', async () => {
    const root = await fresh();
    await rm(join(root, 'src/assets/art/hero.jpg'));
    await place(root, 'src/assets/local/hero.jpg', 'plain.jpg');
    expect(await report(root)).toMatch(/hero.*src\/assets\/art/);
  });

  test('artwork extensions are the ones the site accepts', async () => {
    const upper = await fresh();
    await rm(join(upper, 'src/assets/art/hero.jpg'));
    await place(upper, 'src/assets/art/hero.JPG', 'plain.jpg');
    await put(upper, 'IMAGE-CREDITS.md', 'hero.JPG projects.png personal.png taking-in.png.');
    expect(await findProblems(upper)).toEqual([]);

    const mixed = await fresh();
    await rm(join(mixed, 'src/assets/art/hero.jpg'));
    await place(mixed, 'src/assets/art/hero.Jpg', 'plain.jpg');
    expect(await report(mixed)).toMatch(/No approved hero artwork/);
  });

  test('missing folders are problems, not crashes', async () => {
    const empty = join(tmp, 'empty');
    await mkdir(empty);
    const problems = await report(empty);
    expect(problems).toMatch(/Projects.*at least two/);
    expect(problems).toMatch(/taking-in.*src\/assets\/art/);
  });
});

describe('cleaning photos', () => {
  test('cleaning removes the location and keeps it upright', async () => {
    const root = await fresh();
    await place(root, 'sideways.jpg', 'sideways.jpg');
    const sideways = join(root, 'sideways.jpg');
    await cleanPhoto(sideways);
    expect(await exifr.gps(sideways)).toBeUndefined();
    const m = await sharp(await readFile(sideways)).metadata();
    expect([m.width, m.height]).toEqual([1600, 2400]);
  });

  test.each(['gps.png', 'gps.webp', 'xmp.jpg', 'xmp.png', 'xmp.webp'])(
    'removes the location from %s without enlarging it',
    async (name) => {
      const root = await fresh();
      await place(root, name, name);
      expect(await hasLocation(await readFile(join(root, name)))).toBe(true);
      await cleanPhoto(join(root, name));
      const bytes = await readFile(join(root, name));
      expect(await hasLocation(bytes)).toBe(false);
      expect((await sharp(bytes).metadata()).width).toBe(60);
    },
  );

  test('names an unreadable photo, leaves it alone, and carries on', async () => {
    const root = await fresh();
    const folder = 'src/content/personal';
    // Cut short: its details can be read but the picture cannot.
    const cut = (await readFile(picture['sideways.jpg'])).subarray(0, 3000);
    await put(root, `${folder}/a-cut.jpg`, cut);
    await put(root, `${folder}/b-junk.jpg`, 'not a picture');
    await place(root, `${folder}/c-located.JPG`, 'gps.jpg');
    await place(root, `${folder}/d-wide.jpg`, 'wide.jpg');
    const before = await readdir(join(root, folder));

    const { changed, problems } = await cleanContent(root);

    expect(changed).toEqual([`${folder}/c-located.JPG`, `${folder}/d-wide.jpg`]);
    expect(problems.join('\n')).toMatch(/a-cut\.jpg[\s\S]*b-junk\.jpg/);
    expect(await readFile(join(root, `${folder}/a-cut.jpg`))).toEqual(cut);
    expect(await readdir(join(root, folder))).toEqual(before);
    expect((await sharp(await readFile(join(root, `${folder}/d-wide.jpg`))).metadata()).width).toBe(2400);
  });
});

describe('the commands', () => {
  const run = (script: string, cwd: string) =>
    new Promise<{ code: number; out: string }>((resolve) => {
      const path = fileURLToPath(new URL(`../../scripts/${script}`, import.meta.url));
      execFile(process.execPath, [path], { cwd }, (error, stdout, stderr) =>
        resolve({ code: error ? Number(error.code) : 0, out: stdout + stderr }),
      );
    });

  test('"photos" says when there was nothing to change, then what it changed', async () => {
    const root = await fresh();
    expect(await run('clean-photos.mjs', root)).toEqual({
      code: 0,
      out: expect.stringContaining('Nothing to change'),
    });
    await place(root, 'src/content/personal/cafe.jpg', 'gps.jpg');
    expect((await run('clean-photos.mjs', root)).out).toMatch(/Changed src\/content\/personal\/cafe\.jpg/);
  });

  test('"photos" does not call a HEIC photo fine', async () => {
    const root = await fresh();
    await put(root, 'src/content/personal/IMG_1.HEIC', 'x');
    const { code, out } = await run('clean-photos.mjs', root);
    expect(code).toBe(1);
    expect(out).toMatch(/IMG_1\.HEIC.*JPG/);
  });

  test('"check:launch" exits 1 only when there are problems', async () => {
    const root = await fresh();
    expect((await run('check-launch.mjs', root)).code).toBe(0);
    await rm(join(root, 'src/assets/art/hero.jpg'));
    const { code, out } = await run('check-launch.mjs', root);
    expect(code).toBe(1);
    expect(out).toMatch(/hero/);
  });
});
