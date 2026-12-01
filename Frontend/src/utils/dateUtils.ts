/** Date-only values travel as "yyyy-MM-dd" (the API uses DateOnly). */
const pad = (n: number) => String(n).padStart(2, '0');

export function toApiDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseApiDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** The business day in India (UTC+5:30), matching how the server dates invoices. */
export function todayInIndia(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`;
}

export function addDays(value: string, days: number): string {
  const d = parseApiDate(value);
  d.setDate(d.getDate() + days);
  return toApiDate(d);
}

export type RangePreset = 'all' | 'month' | 'last30';

/** Reporting windows used by the dashboards, in the Indian business day. 'all' sends no filter. */
export function rangeForPreset(preset: RangePreset, now: Date = new Date()): { from?: string; to?: string } {
  if (preset === 'all') {
    return {};
  }
  const today = todayInIndia(now);
  return preset === 'month' ? { from: `${today.slice(0, 8)}01`, to: today } : { from: addDays(today, -29), to: today };
}
