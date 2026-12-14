import { getCollection, type CollectionEntry } from 'astro:content';

export type Chapter = CollectionEntry<'codex'>;
export const chapterUrl = (chapter: Chapter) => `/codex/${chapter.id}/`;
export const chapterNumber = (chapter: Chapter) => String(chapter.data.number).padStart(2, '0');

export function chapterFor(chapters: readonly Chapter[], number: number) {
  return chapters.find(chapter => chapter.data.number === number)!;
}

export async function getChapters() {
  return (await getCollection('codex')).sort((left, right) => left.data.number - right.data.number);
}
