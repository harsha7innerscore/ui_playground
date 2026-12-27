export function defaultYear(now: Date = new Date()): number {
  return now.getUTCMonth() < 2 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
}

export function yearRange(year: number, now: Date = new Date()): { from: string; to: string } {
  const from = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const to = year === now.getUTCFullYear() && now < yearEnd ? now : yearEnd;
  return { from: from.toISOString(), to: to.toISOString() };
}

export function isValidUsername(u: string): boolean {
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(u);
}

export function parseYear(raw: string | null | undefined, now: Date = new Date()): number | null {
  if (!raw) return defaultYear(now);
  if (!/^\d{4}$/.test(raw)) return null;
  const y = Number(raw);
  return y >= 2008 && y <= now.getUTCFullYear() ? y : null;
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
