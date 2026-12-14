// Forward the old /practice/ address to /rituals/, keeping ?session= and #timer intact.
const target = document.querySelector<HTMLElement>('[data-legacy-redirect]')?.dataset.legacyRedirect ?? '/rituals/';
const destination = target + location.search + location.hash;
document.querySelector<HTMLAnchorElement>('[data-legacy-link]')?.setAttribute('href', destination);
location.replace(destination);
export {};
