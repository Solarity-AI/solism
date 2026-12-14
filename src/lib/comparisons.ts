// Comparisons: six ranked essays from src/data/comparisons.json, validated when the site builds.
// This module has no Astro imports so Node tests can load it directly.
import { editionChapterNumbers } from './chapter-numbers.ts';
import data from '../data/comparisons.json' with { type: 'json' };
import { comparisonPages } from './navigation.ts';

export interface ComparisonSource { title: string; locator: string; url: string }
export interface ComparisonEntry {
  rank: number;
  name: string;
  idea: string;
  agreement: string;
  disagreement: string;
  chapter: number;
  source: ComparisonSource;
}
export interface Comparison { title: string; intro: string; entries: ComparisonEntry[] }

export const entriesPerPage = 10;
const filled = (value: unknown) => typeof value === 'string' && value.trim().length > 0;

/** Throws on any inconsistency so an incomplete comparison never builds. */
export function validateComparisons(input: Record<string, Comparison>, chapterNumbers: readonly number[] = editionChapterNumbers) {
  const problems: string[] = [];
  const expected = comparisonPages.map(page => page.slug);
  const keys = Object.keys(input);
  if ([...keys].sort().join() !== [...expected].sort().join()) problems.push(`pages ${keys.join(', ')}; expected ${expected.join(', ')}`);
  const names = new Map<string, string>();
  for (const page of comparisonPages) {
    const comparison = input[page.slug];
    if (!comparison) continue;
    if (!filled(comparison.title) || !filled(comparison.intro)) problems.push(`${page.slug}: missing title or intro`);
    if (comparison.entries?.length !== entriesPerPage) problems.push(`${page.slug}: ${comparison.entries?.length ?? 0} entries, expected ${entriesPerPage}`);
    (comparison.entries ?? []).forEach((entry, index) => {
      const where = `${page.slug} #${index + 1}`;
      if (entry.rank !== index + 1) problems.push(`${where}: rank ${entry.rank}`);
      for (const field of ['name', 'idea', 'agreement', 'disagreement'] as const) {
        if (!filled(entry[field])) problems.push(`${where}: missing ${field}`);
      }
      if (!chapterNumbers.includes(entry.chapter)) problems.push(`${where}: invalid chapter ${entry.chapter}`);
      if (!filled(entry.source?.title) || !filled(entry.source?.locator) || !/^https:\/\/\S+$/.test(entry.source?.url ?? '')) {
        problems.push(`${where}: incomplete source`);
      }
      const name = entry.name?.trim().toLowerCase();
      if (name && names.has(name)) problems.push(`${where}: ${entry.name} also appears in ${names.get(name)}`);
      if (name) names.set(name, page.slug);
    });
  }
  if (problems.length) throw new Error(`Comparison data is invalid:\n${problems.join('\n')}`);
}

export const comparisons = data as Record<string, Comparison>;
validateComparisons(comparisons);
