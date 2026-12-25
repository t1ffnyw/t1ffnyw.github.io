import { expect, test } from 'vitest';
import { entryHref, extraCodeLink, hasPage, outsideLinks, visible, type AnyEntry } from '../../src/lib/entries';

type Over = Partial<Pick<AnyEntry, 'id' | 'collection' | 'body'>> &
  Partial<Omit<AnyEntry['data'], 'added'>> & { added?: string };

const make = ({ id = 'x', collection = 'projects', body, added = '2026-12-25', ...data }: Over): AnyEntry => ({
  id,
  collection,
  body,
  data: { title: 'T', draft: false, ...data, added: new Date(added) },
});

test('newest first, ties by title', () =>
  expect(visible([make({ title: 'B' }), make({ title: 'A' }), make({ title: 'New', added: '2027-01-01' })], false)
    .map((e) => e.data.title)).toEqual(['New', 'A', 'B']));

test('drafts only when asked', () => {
  const d = [make({ draft: true })];
  expect(visible(d, false)).toHaveLength(0);
  expect(visible(d, true)).toHaveLength(1);
});

test('the given list is left unchanged', () => {
  const given = [make({ title: 'B' }), make({ title: 'D', draft: true }), make({ title: 'A' })];
  for (const showDrafts of [false, true]) {
    const copy = [...given];
    expect(visible(given, showDrafts)).not.toBe(given);
    expect(given).toEqual(copy);
  }
});

test('blank write-up is not a page', () => {
  expect(hasPage(make({ body: ' \n\n ' }))).toBe(false);
  expect(hasPage(make({ body: undefined }))).toBe(false);
  expect(hasPage(make({ body: 'Story' }))).toBe(true);
});

test('name goes to the page, then live, code, link, or nowhere', () => {
  const l = { live: 'https://l.com', code: 'https://c.com' };
  expect(entryHref(make({ id: 'x', body: 'Story', ...l }))).toBe('/projects/x/');
  expect(entryHref(make(l))).toBe('https://l.com');
  expect(entryHref(make({ code: 'https://c.com' }))).toBe('https://c.com');
  expect(entryHref(make({ link: 'https://b.com' }))).toBe('https://b.com');
  expect(entryHref(make({}))).toBeNull();
});

test('outside link wording', () => {
  expect(outsideLinks(make({ live: 'https://l.com', code: 'https://c.com' })).map((x) => x.label))
    .toEqual(['See it live', 'Code']);
  const label = (kind: string) => outsideLinks(make({ kind, link: 'https://b.com' }))[0].label;
  expect(['book', 'video', 'article', 'podcast', 'music', 'other'].map(label))
    .toEqual(['Find the book', 'Watch it', 'Read it', 'Listen', 'Listen', 'Take a look']);
});

test('a separate code link only when the name has no page and already goes live', () => {
  const l = { live: 'https://l.com', code: 'https://c.com' };
  expect(extraCodeLink(make(l))).toBe('https://c.com');
  expect(extraCodeLink(make({ body: 'Story', ...l }))).toBeNull();
  expect(extraCodeLink(make({ code: 'https://c.com' }))).toBeNull();
  expect(extraCodeLink(make({ live: 'https://l.com' }))).toBeNull();
});
