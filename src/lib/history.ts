// History is optional. Keep the current interaction usable if the browser limits writes.
export function replaceHistory(state: unknown, url?: string | URL) {
  try {
    history.replaceState(state, '', url);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    if (import.meta.env.DEV) console.warn('Browser history update unavailable.', error);
  }
}
