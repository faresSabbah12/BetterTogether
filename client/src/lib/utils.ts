export { cn } from 'cn';

/**
 * Reads a date from the API. The server stores UTC but sends rows read back from
 * SQLite without a "Z"; without one the browser would take them as local time.
 */
export const parseServerDate = (iso: string) =>
  new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`);
