// The primary navigation: one source for the masthead, the sitemap and the tests.
// This module has no Astro imports so Node tests can load it directly.

export interface NavLink { name: string; url: string; label?: string }
export interface NavGroup { name: string; links: NavLink[] }
export type NavItem =
  | { kind: 'link'; name: string; url: string }
  | { kind: 'menu'; name: string; id: string; prefixes: string[]; groups: NavGroup[] };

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

const teach = ['/principles/', '/codex/', '/rituals/', '/about/', '/comparisons/', '/quotes/'];
export const navigation: NavItem[] = [
  {
    kind: 'menu', name: 'Teachings', id: 'teachings', prefixes: teach,
    groups: [
      { name: 'Foundations', links: ['Principles', 'Codex', 'Daily Rituals', 'Origins'].map((name,i) => ({ name, url: teach[i] })) },
      ...comparisonKinds.map(kind => ({
        name: kind.name,
        links: comparisonPages.filter(page => page.kind === kind.name)
          .map(page => ({ name: page.subject, url: page.url, label: page.title })),
      })),
      { name: 'Quotes', links: quoteLinks }
    ],
  },
  {
    kind: 'menu', name: 'Library', id: 'library', prefixes: ['/library/'],
    groups: [
      { name: 'Browse', links: [{ name:'Library Overview', url:'/library/' }, { name:'Concept Index', url:'/library/concepts/' }] },
      { name: 'Sections', links: [
        { name:'Mythology', url:'/library/mythology/' },
        { name:'Esotericism', url:'/library/esotericism/' },
        { name:'Practical Magic', url:'/library/practical-magic/' },
        { name:'Mystery Schools & Orders', url:'/library/mystery-schools-and-orders/' },
        { name:'Science & Technology', url:'/library/science-and-technology/' },
        { name:'Pop Culture', url:'/library/pop-culture/' },
      ] }
    ],
  },
  {
    kind: 'menu', name: 'Lab', id: 'lab', prefixes: ['/lab/'],
    groups: [{ name: 'Lab', links: [
      { name:'Lab Overview', url:'/lab/' },
      { name:'Psychic Experiments', url:'/lab/psychic/' },
      { name:'Consciousness Experiments', url:'/lab/consciousness/' },
      { name:'Cognitive Experiments', url:'/lab/cognitive/' },
      { name:'Experimental Methods', url:'/lab/methods/' },
      { name:'Personal Results', url:'/lab/results/' },
    ] }],
  },
  { kind:'link', name:'Brotherhood', url:'/brotherhood/' }
];
