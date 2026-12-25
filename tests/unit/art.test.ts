import { expect, test } from 'vitest';
import { pickArt } from '../../src/lib/art';

const art = { '/src/assets/art/hero.png': 'art hero' };
const local = { '/src/assets/local/hero.jpg': 'local hero' };

test('art wins over local', () => {
  expect(pickArt('hero', art, local)).toBe('art hero');
});

test('local is used when art has none', () => {
  expect(pickArt('hero', {}, local)).toBe('local hero');
});

test('neither gives undefined', () => {
  expect(pickArt('hero', {}, {})).toBeUndefined();
});

test("another slot's file is never returned", () => {
  const others = {
    '/src/assets/local/hero-old.jpg': 'old',
    '/src/assets/local/my-hero.jpg': 'mine',
    '/src/assets/local/projects.png': 'projects',
  };
  expect(pickArt('hero', others, others)).toBeUndefined();
});

test('an uppercase extension is found', () => {
  expect(pickArt('hero', { '/src/assets/art/hero.JPG': 'upper' }, {})).toBe('upper');
});
