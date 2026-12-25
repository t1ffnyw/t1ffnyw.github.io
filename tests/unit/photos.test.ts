import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { capPhotoWidth } from '../../src/lib/photos';

let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'photos-'));
  const blank = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: '#ccc' } }).jpeg();
  await blank(2000, 1000).toFile(join(dir, 'wide photo.jpg'));
  await blank(300, 200).toFile(join(dir, 'small.jpg'));
  // Stored sideways, as phones do: 1600 wide on disk but 900 wide when shown.
  await blank(1600, 900).withMetadata({ orientation: 6 }).toFile(join(dir, 'turned.jpg'));
});

afterAll(() => rm(dir, { recursive: true }));

async function widthGiven(src: string) {
  const set: Record<string, unknown> = {};
  await capPhotoWidth.element.visit(
    { properties: { src } },
    { fileURL: pathToFileURL(join(dir, 'entry.md')), setProperty: (_node, key, value) => (set[key] = value) },
  );
  return set.width;
}

test('a wide photo in a write-up is capped', async () => {
  expect(await widthGiven('./wide%20photo.jpg')).toBe(1200);
});

test('small and sideways photos are not stretched', async () => {
  expect(await widthGiven('./small.jpg')).toBeUndefined();
  expect(await widthGiven('./turned.jpg')).toBeUndefined();
});

test('pictures from elsewhere are left alone', async () => {
  expect(await widthGiven('https://example.com/a.jpg')).toBeUndefined();
  expect(await widthGiven('/favicon.svg')).toBeUndefined();
});
