/** Case, diacritics and curly quotation marks do not affect a search. */
export function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’ʼ′]/g, "'").replace(/[“”″]/g, '"')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}
