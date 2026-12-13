import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { chapterUrl } from '../lib/codex';

export const GET: APIRoute = async ({ site }) => {
  const chapters = await getCollection('codex');
  const paths = ['/', '/codex/', '/practice/', '/questions/', '/about/', '/quotes/', '/codex/read-all/',
    ...chapters.map(chapterUrl)];
  const entries = paths.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
