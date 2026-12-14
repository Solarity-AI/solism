import { replaceHistory } from '../lib/history';
// Brotherhood perspectives. Without JavaScript, and in print, all three sections stay visible
// and the links jump to them. With JavaScript, the links switch which perspective is shown.

const root = document.querySelector<HTMLElement>('[data-perspectives]');
if (root) {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-perspective-link]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-perspective]')];

  const show = (id: string, focus: 'link' | 'panel' | 'none' = 'none') => {
    for (const link of links) {
      const active = link.dataset.perspectiveLink === id;
      if (active) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
      if (active && focus === 'link') link.focus();
    }
    for (const panel of panels) panel.classList.toggle('is-active', panel.dataset.perspective === id);
    if (focus === 'panel') panels.find(panel => panel.dataset.perspective === id)?.focus({ preventScroll: true });
  };

  root.classList.add('is-switching');
  const fromHash = panels.find(panel => `#${panel.id}` === location.hash);
  show(fromHash?.id ?? panels[0].id);

  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      event.preventDefault();
      show(link.dataset.perspectiveLink!);
      replaceHistory(null, `#${link.dataset.perspectiveLink}`);
    });
    link.addEventListener('keydown', event => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const edge = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : -1;
      if (!step && edge < 0) return;
      event.preventDefault();
      const next = links[edge >= 0 ? edge : (index + step + links.length) % links.length];
      show(next.dataset.perspectiveLink!, 'link');
    });
  });

  addEventListener('hashchange', () => {
    const target = panels.find(panel => `#${panel.id}` === location.hash);
    if (target) show(target.id);
  });
}
export {};
