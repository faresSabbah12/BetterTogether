export { cn } from 'cn';

/**
 * Reads a date from the API. The server stores UTC but sends rows read back from
 * SQLite without a "Z"; without one the browser would take them as local time.
 */
export const parseServerDate = (iso: string) =>
  new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`);

export const formatServerDate = (iso: string, lang: string, withTime = false) =>
  parseServerDate(iso).toLocaleString(lang, {
    dateStyle: 'medium',
    ...(withTime && { timeStyle: 'short' }),
  });

/** One page of `items`, with the page clamped: a delete or a filter change can empty the last one. */
export function paginate<T>(items: T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pageCount);
  return { pageCount, page: current, rows: items.slice((current - 1) * size, current * size) };
}
