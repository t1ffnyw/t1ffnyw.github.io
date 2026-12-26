import { z } from 'astro/zod';
import { expect, test } from 'vitest';
import { personalSchema, projectSchema, takingInSchema } from '../../src/lib/schemas';

const base = { title: 'T', note: 'N', added: '2026-12-25' };
const image = () => z.string();

test('project needs code or live', () => {
  expect(projectSchema.safeParse(base).success).toBe(false);
  expect(projectSchema.safeParse({ ...base, code: 'https://a.com' }).success).toBe(true);
});

test('links must be web addresses', () =>
  expect(projectSchema.safeParse({ ...base, code: 'javascript:alert(1)' }).success).toBe(false));

test('photo needs a description', () => {
  const p = { ...base, kind: 'café', photo: './a.jpg' };
  expect(personalSchema(image).safeParse(p).success).toBe(false);
  expect(personalSchema(image).safeParse({ ...p, photoDescription: 'D' }).success).toBe(true);
});

test('the photo is on the entry page unless turned off', () => {
  const p = { ...base, kind: 'café' };
  expect(personalSchema(image).parse(p).photoOnPage).toBe(true);
  expect(personalSchema(image).parse({ ...p, photoOnPage: false }).photoOnPage).toBe(false);
});

test('labels come from the list', () => {
  expect(takingInSchema.safeParse({ ...base, kind: 'book' }).success).toBe(true);
  expect(takingInSchema.safeParse({ ...base, kind: 'café' }).success).toBe(false);
});

test('note is required and draft defaults to false', () => {
  expect(takingInSchema.safeParse({ ...base, note: '', kind: 'book' }).success).toBe(false);
  expect(takingInSchema.parse({ ...base, kind: 'book' }).draft).toBe(false);
});

test('required fields cannot be missing or blank', () => {
  const item = { ...base, kind: 'book' };
  for (const bad of [
    { ...item, added: undefined },
    { ...item, title: undefined },
    { ...item, note: '   ' },
  ])
    expect(takingInSchema.safeParse(bad).success).toBe(false);
  expect(takingInSchema.parse(item).added).toBeInstanceOf(Date);
});

test('a live link alone is enough for a project', () =>
  expect(projectSchema.safeParse({ ...base, live: 'https://a.com' }).success).toBe(true));

test('a blank "added" is not read as 1970', () =>
  expect(takingInSchema.safeParse({ ...base, kind: 'book', added: null }).success).toBe(false));

test('accepts "fun" as a Personal label only', () => {
  expect(personalSchema(image).safeParse({ ...base, kind: 'fun' }).success).toBe(true);
  expect(takingInSchema.safeParse({ ...base, kind: 'fun' }).success).toBe(false);
});
