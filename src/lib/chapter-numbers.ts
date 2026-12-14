// The data validators run outside Astro, before the chapter collection is available.
export const chapterCount = 8;
export const editionChapterNumbers: readonly number[] = Array.from({ length: chapterCount }, (_, i) => i + 1);
