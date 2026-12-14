// Disclosure navigation. Without JavaScript the native <details> elements still open every menu,
// and at desktop widths the stylesheet shows all items. This script adds the expected extras:
// one menu at a time, Escape closes and returns focus, outside clicks and focus loss close.

const nav = document.querySelector<HTMLElement>('[data-site-nav]');
const compact = nav?.querySelector<HTMLDetailsElement>('[data-nav-compact]');
const menus = [...(nav?.querySelectorAll<HTMLDetailsElement>('[data-nav-menu]') ?? [])];
const wide = matchMedia('(min-width: 881px)');

const summaryOf = (details: HTMLDetailsElement) => details.querySelector<HTMLElement>(':scope > summary')!;
const closeMenu = (details: HTMLDetailsElement, returnFocus = false) => {
  if (!details.open) return;
  details.open = false;
  if (returnFocus) summaryOf(details).focus();
};

/** At desktop widths the compact Menu wrapper is always open, so its items are always reachable. */
const syncCompact = () => {
  if (!compact) return;
  compact.open = wide.matches;
  compact.dataset.wide = String(wide.matches);
};

if (nav && compact) {
  syncCompact();
  wide.addEventListener('change', () => {
    menus.forEach(menu => closeMenu(menu));
    syncCompact();
  });

  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (menu.open) menus.filter(other => other !== menu).forEach(other => closeMenu(other));
    });
    // On desktop a dropdown closes once focus moves beyond it.
    menu.addEventListener('focusout', event => {
      const next = (event as FocusEvent).relatedTarget as Node | null;
      if (next && !menu.contains(next)) closeMenu(menu);
    });
  }

  compact.addEventListener('focusout', event => {
    const next = event.relatedTarget as Node | null;
    if (!wide.matches && next && !compact.contains(next)) closeMenu(compact);
  });
  nav.addEventListener('click', event => {
    if (!(event.target instanceof Element) || !event.target.closest('a')) return;
    menus.forEach(menu => closeMenu(menu));
    if (!wide.matches) closeMenu(compact);
  });

  compact.addEventListener('toggle', () => {
    if (!compact.open) menus.forEach(menu => closeMenu(menu));
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = menus.find(menu => menu.open);
    if (open) {
      event.preventDefault();
      closeMenu(open, true);
    } else if (!wide.matches && compact.open) {
      event.preventDefault();
      closeMenu(compact, true);
    }
  });

  document.addEventListener('click', event => {
    const target = event.target as Node;
    for (const menu of menus) if (menu.open && !menu.contains(target)) closeMenu(menu);
    if (!wide.matches && compact.open && !compact.contains(target)) closeMenu(compact);
  });
}
export {};
