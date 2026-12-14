import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { chapterUrl } from '../lib/codex';
import { sections, groups } from '../lib/library';
import { comparisonPages } from '../lib/navigation';

export const GET: APIRoute = async ({ site }) => {
  const chapters = await getCollection('codex');
  // Canonical routes only. The /practice/ alias forwards to /rituals/ and stays out of the sitemap.
  const paths = ['/', '/principles/', '/codex/', '/codex/read-all/', '/rituals/', '/brotherhood/', '/about/',
    '/quotes/', '/quotes/selected/', ...comparisonPages.map(page => page.url), ...chapters.map(chapterUrl),
    '/library/', '/library/concepts/', ...sections.map(s=>s.path), ...groups.map(g=>g.path), '/search/',
    '/lab/', '/lab/psychic/', '/lab/consciousness/', '/lab/cognitive/', '/lab/methods/'];
  const entries = paths.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
