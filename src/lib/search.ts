export const normalizeSearch = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const matchesSearch = (query: string, ...fields: Array<string | number | null | undefined>) => {
  const haystack = normalizeSearch(fields.filter(field => field != null).join(" "));
  return normalizeSearch(query).split(/\s+/).every(word => haystack.includes(word));
};
