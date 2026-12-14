// Quotations: one validated source for the collection at /quotes/ and every featured placement.
// This module has no Astro imports so Node tests can load it directly.
import { editionChapterNumbers } from './chapter-numbers.ts';
import data from '../data/quotations.json' with { type: 'json' };
import { sessions } from './practice.ts';
import { normalizeSearch } from './search-text.ts';

export { normalizeSearch };

export type SectionId = 'aphorisms' | 'voices' | 'texts';

export interface Quote {
  id: string;
  chapter: number;
  theme: string;
  text: string;
  author?: string;
  work?: string;
  url?: string;
  context?: string;
}

export interface SourceNote {
  adjacentTo: string;
  label: string;
  text: string;
  url: string;
  linkLabel: string;
}

export const sections: ReadonlyArray<{ id: SectionId; prefix: 'S' | 'F' | 'E'; title: string; size: number }> = [
  { id: 'aphorisms', prefix: 'S', title: 'Solist Aphorisms', size: 20 },
  { id: 'voices', prefix: 'F', title: 'Great Minds', size: 20 },
  { id: 'texts', prefix: 'E', title: 'Esoteric Scriptures', size: 10 },
];

/** Selected Quotes: a curated view of existing records, in reading order. Never a copy. */
export const selectedIds = ['S01', 'S03', 'S04', 'S07', 'S08', 'S14', 'S16', 'S20', 'F01', 'F10'] as const;


export const quotes: readonly Quote[] = data.entries;
export const sourceNote: SourceNote = data.sourceNote;
export const featured = data.featured;

const byId = new Map(quotes.map(quote => [quote.id, quote]));

export function quoteById(id: string) {
  const quote = byId.get(id);
  if (!quote) throw new Error(`Unknown quotation: ${id}`);
  return quote;
}

export const sectionOf = (quote: Quote) => sections.find(section => section.prefix === quote.id[0])!;
export const anchorId = (quote: Quote) => quote.id.toLowerCase();
export const permalink = (quote: Quote) => `/quotes/#${anchorId(quote)}`;
/** The running number across the whole edition, 01 to 50. */
export const runningNumber = (quote: Quote) => String(quotes.indexOf(quote) + 1).padStart(2, '0');
export const isAphorism = (quote: Quote) => quote.id.startsWith('S');
/** Solist aphorisms stay anonymous: their credit names the edition, never a person. */
export const aphorismLabel = (quote: Quote) => `Solist aphorism ${quote.id.slice(1)}`;
export const quotesIn = (section: SectionId) => quotes.filter(quote => sectionOf(quote).id === section);

/**
 * Splits text so short words ("I", "a", "If my") stay on the line of the word after them.
 * Display only: joining the segments always gives back the original text.
 */
export function lineSegments(text: string) {
  return text.split(/((?<=^|\s)(?:\p{L}{1,2} )+\S+)/u)
    .map((part, index) => ({ text: part, together: index % 2 === 1 }))
    .filter(segment => segment.text);
}

export const chapterEpigraph = (number: number) => quoteById(featured.chapters[String(number) as keyof typeof featured.chapters]);
export const practiceReading = (sessionId: string) => quoteById(featured.practice[sessionId as keyof typeof featured.practice]);

/** Throws on any inconsistency so a broken edition never builds. */
export function validateQuotations(chapterNumbers: readonly number[] = editionChapterNumbers) {
  const problems: string[] = [];
  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const quote of quotes) {
    if (!/^[SFE]\d{2}$/.test(quote.id)) problems.push(`${quote.id}: malformed ID`);
    if (ids.has(quote.id)) problems.push(`${quote.id}: duplicate ID`);
    ids.add(quote.id);
    const normalized = normalizeSearch(quote.text).replace(/[^\p{L}\p{N}]+/gu, ' ');
    if (texts.has(normalized)) problems.push(`${quote.id}: duplicate text`);
    texts.add(normalized);
    if (!quote.text.trim() || !quote.theme.trim()) problems.push(`${quote.id}: missing text or theme`);
    if (!chapterNumbers.includes(quote.chapter)) problems.push(`${quote.id}: invalid chapter ${quote.chapter}`);
    if (isAphorism(quote)) {
      if (quote.author || quote.work || quote.url) problems.push(`${quote.id}: a Solist aphorism names no author or source`);
    } else if (!quote.author?.trim() || !quote.work?.trim() || !/^https:\/\//.test(quote.url ?? '')) {
      problems.push(`${quote.id}: missing author, work or https source`);
    }
    if ('editor' in quote) problems.push(`${quote.id}: private field in public data`);
  }
  for (const section of sections) {
    const found = quotesIn(section.id);
    if (found.length !== section.size) problems.push(`${section.id}: ${found.length} entries, expected ${section.size}`);
    found.forEach((quote, index) => {
      if (Number(quote.id.slice(1)) !== index + 1) problems.push(`${quote.id}: out of order in ${section.id}`);
    });
  }
  const placements = [featured.home, featured.about,
    ...Object.values(featured.chapters), ...Object.values(featured.practice)];
  for (const id of placements) if (!ids.has(id)) problems.push(`dangling placement ${id}`);
  if (new Set(placements).size !== placements.length) problems.push('a quotation is featured twice');
  const chapterKeys = Object.keys(featured.chapters).map(Number).sort((a, b) => a - b);
  if (chapterKeys.join() !== [...chapterNumbers].sort((a, b) => a - b).join()) problems.push('every chapter needs exactly one epigraph');
  const practiceKeys = Object.keys(featured.practice).sort().join();
  if (practiceKeys !== sessions.map(session => session.id).sort().join()) problems.push('practice readings must match the session IDs');
  for (const id of selectedIds) if (!ids.has(id)) problems.push(`dangling selection ${id}`);
  if (new Set(selectedIds).size !== selectedIds.length) problems.push('a quotation is selected twice');
  if (!ids.has(sourceNote.adjacentTo) || !/^https:\/\//.test(sourceNote.url)) problems.push('invalid source note');
  if (problems.length) throw new Error(`Quotation data is invalid:\n${problems.join('\n')}`);
}

validateQuotations();
