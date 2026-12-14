// The primary navigation: one source for the masthead, the sitemap and the tests.
// This module has no Astro imports so Node tests can load it directly.

export interface NavLink { name: string; url: string; label?: string }
export interface NavGroup { name: string; links: NavLink[] }
export type NavItem =
  | { kind: 'link'; name: string; url: string }
  | { kind: 'menu'; name: string; id: string; prefix: string; groups: NavGroup[] };

export const comparisonKinds = [
  { key: 'closest', name: 'Closest' },
  { key: 'opposing', name: 'Opposing' },
] as const;
export const comparisonSubjects = [
  { key: 'philosophies', name: 'Philosophies' },
  { key: 'religions', name: 'Religions' },
  { key: 'historical-figures', name: 'Historical Figures' },
] as const;

/** The six comparison essays, in menu order. */
export const comparisonPages = comparisonKinds.flatMap(kind => comparisonSubjects.map(subject => ({
  slug: `${kind.key}-${subject.key}`,
  kind: kind.name,
  subject: subject.name,
  title: `${kind.name} ${subject.name}`,
  url: `/comparisons/${kind.key}-${subject.key}/`,
})));

export const quoteLinks: NavLink[] = [
  { name: 'Selected Quotes', url: '/quotes/selected/' },
  { name: 'Solist Aphorisms', url: '/quotes/#aphorisms' },
  { name: 'Great Minds', url: '/quotes/#voices' },
  { name: 'Esoteric Scriptures', url: '/quotes/#texts' },
  { name: 'All Quotes', url: '/quotes/' },
];

export const navigation: NavItem[] = [
  { kind: 'link', name: 'Principles', url: '/principles/' },
  { kind: 'link', name: 'Codex', url: '/codex/' },
  { kind: 'link', name: 'Rituals', url: '/rituals/' },
  { kind: 'link', name: 'Brotherhood', url: '/brotherhood/' },
  {
    kind: 'menu', name: 'Comparisons', id: 'comparisons', prefix: '/comparisons/',
    groups: comparisonKinds.map(kind => ({
      name: kind.name,
      links: comparisonPages.filter(page => page.kind === kind.name)
        .map(page => ({ name: page.subject, url: page.url, label: page.title })),
    })),
  },
  { kind: 'menu', name: 'Quotes', id: 'quotes', prefix: '/quotes/', groups: [{ name: 'Quotes', links: quoteLinks }] },
  { kind: 'link', name: 'Origins', url: '/about/' },
];
