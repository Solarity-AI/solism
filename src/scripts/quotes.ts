import { replaceHistory } from '../lib/history';
// Progressive search for /quotes/. Without JavaScript every quotation stays visible and every link works.
import { normalizeSearch } from '../lib/search-text';

type Filters = { q: string; chapter: string };

const search = document.querySelector<HTMLInputElement>('#quote-search')!;
const chapter = document.querySelector<HTMLSelectElement>('#quote-chapter')!;
const count = document.querySelector<HTMLElement>('#quote-count')!;
const clear = document.querySelector<HTMLButtonElement>('#quote-clear')!;
const empty = document.querySelector<HTMLElement>('#quote-empty')!;
const reset = document.querySelector<HTMLButtonElement>('#quote-reset')!;
const sourceNote = document.querySelector<HTMLElement>('[data-source-note]');
const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')].map(section => ({
  section,
  label: document.querySelector<HTMLElement>(`[data-count="${section.id}"]`),
  entries: [...section.querySelectorAll<HTMLElement>('[data-quote]')].map(element => ({
    element,
    chapter: element.dataset.chapter!,
    haystack: normalizeSearch([...element.querySelectorAll('[data-search]')].map(node => node.textContent).join(' ')),
  })),
}));
const total = sections.reduce((sum, group) => sum + group.entries.length, 0);

function updateCount(label: HTMLElement | null, text: string) {
  if (label && label.textContent !== text) label.textContent = text;
}

function apply({ q, chapter: selected }: Filters, remember = true) {
  const words = normalizeSearch(q).split(' ').filter(Boolean);
  let shown = 0;
  for (const { section, label, entries } of sections) {
    let visible = 0;
    for (const entry of entries) {
      const matches = (!selected || entry.chapter === selected) && words.every(word => entry.haystack.includes(word));
      entry.element.toggleAttribute('hidden', !matches);
      if (matches) visible++;
    }
    shown += visible;
    section.toggleAttribute('hidden', visible === 0);
    updateCount(label, String(visible));
  }
  sourceNote?.toggleAttribute('hidden', Boolean(sourceNote.previousElementSibling?.hasAttribute('hidden')));
  const filtering = words.length > 0 || Boolean(selected);
  updateCount(count, filtering ? `${shown} of ${total} quotations` : `${total} quotations`);
  clear.toggleAttribute('hidden', !filtering);
  empty.toggleAttribute('hidden', shown > 0);
  if (remember) replaceHistory({ ...(history.state ?? {}), quoteFilters: filtering ? { q, chapter: selected } : null });
}

const current = (): Filters => ({ q: search.value, chapter: chapter.value });

function clearFilters() {
  search.value = '';
  chapter.value = '';
  apply(current());
}

/** A permalink or section link always reaches its destination, even through a filter. */
function reveal(hash: string, scroll = true) {
  let id = '';
  try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
  const target = id ? document.getElementById(id) : null;
  if (!target || !target.closest('[hidden]')) return;
  clearFilters();
  if (scroll) target.scrollIntoView({ block: 'start' });
}

search.addEventListener('input', () => apply(current()));
chapter.addEventListener('change', () => apply(current()));
clear.addEventListener('click', () => { clearFilters(); search.focus(); });
reset.addEventListener('click', () => { clearFilters(); search.focus(); });
search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
document.addEventListener('click', event => {
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
  if (link && link.pathname === location.pathname && link.hash) reveal(link.hash, false);
});
addEventListener('hashchange', () => reveal(location.hash));
addEventListener('popstate', () => reveal(location.hash));

// Restore a search only when returning through history; a fresh visit or reload always starts with all fifty.
const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
const saved = (navigation?.type === 'back_forward' ? history.state?.quoteFilters ?? null : null) as Filters | null;
search.value = saved?.q ?? '';
chapter.value = saved && [...chapter.options].some(option => option.value === saved.chapter) ? saved.chapter : '';
apply(current(), false);
document.querySelectorAll<HTMLElement>('[data-enhanced]').forEach(node => { node.hidden = false; });
reveal(location.hash);
