import type { SectionId } from '../site';

export type AnyEntry = {
  id: string;
  collection: SectionId;
  body?: string;
  data: {
    title: string;
    added: Date;
    draft: boolean;
    kind?: string;
    code?: string;
    live?: string;
    link?: string;
  };
};

const linkLabels: Record<string, string> = {
  book: 'Find the book',
  video: 'Watch it',
  article: 'Read it',
  podcast: 'Listen',
  music: 'Listen',
  other: 'Take a look',
};

/** Newest first, ties by title. Drafts are left out unless asked for. */
export function visible<T extends AnyEntry>(entries: T[], showDrafts: boolean): T[] {
  return entries
    .filter((e) => showDrafts || !e.data.draft)
    .sort(
      (a, b) =>
        b.data.added.getTime() - a.data.added.getTime() ||
        a.data.title.localeCompare(b.data.title, 'en'),
    );
}

/** An entry gets its own page only when something is written under the fields. */
export function hasPage(e: AnyEntry): boolean {
  return Boolean(e.body?.trim());
}

export function outsideLinks(e: AnyEntry): { label: string; href: string }[] {
  const { live, code, link, kind = 'other' } = e.data;
  const links: { label: string; href: string }[] = [];
  if (live) links.push({ label: 'See it live', href: live });
  if (code) links.push({ label: 'Code', href: code });
  if (link) links.push({ label: linkLabels[kind] ?? linkLabels.other, href: link });
  return links;
}

/** Where the name on the main page goes. */
export function entryHref(e: AnyEntry): string | null {
  if (hasPage(e)) return `/${e.collection}/${e.id}/`;
  return outsideLinks(e)[0]?.href ?? null;
}

/** The repository link to show beside a name that already goes to the live project. */
export function extraCodeLink(e: AnyEntry): string | null {
  return !hasPage(e) && e.data.live ? (e.data.code ?? null) : null;
}
