const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Indian digit grouping (12,34,567.89), independent of the device's Intl support. */
export function formatIndianNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) {
    return '-';
  }
  const negative = value < 0;
  const [intPart, fraction] = Math.abs(value).toFixed(decimals).split('.');
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
  return `${negative ? '-' : ''}${grouped}${fraction ? `.${fraction}` : ''}`;
}

/** Display-only currency formatting. Money arithmetic always happens on the server. */
export function formatCurrency(value: number | null | undefined, decimals = 2): string {
  return value === null || value === undefined ? '-' : `₹${formatIndianNumber(value, decimals)}`;
}

/** "2026-11-23" or an ISO date-time -> "23 Nov 2026". */
export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) {
    return value;
  }
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** A UTC ISO date-time -> "23 Nov 2026, 3:05 pm" in India time (UTC+5:30), like the business day. */
export function formatDateTimeIst(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  const ms = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`);
  if (Number.isNaN(ms)) {
    return value;
  }
  const ist = new Date(ms + 5.5 * 60 * 60 * 1000);
  const hour = ist.getUTCHours();
  const minute = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}, ${hour % 12 === 0 ? 12 : hour % 12}:${minute} ${hour < 12 ? 'am' : 'pm'}`;
}

/** Mobile numbers are stored as digits: show 98765 43210. */
export function formatMobile(mobile: string): string {
  return mobile.length === 10 ? `${mobile.slice(0, 5)} ${mobile.slice(5)}` : mobile;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Quantities may have up to 3 decimals: 2 -> "2", 2.5 -> "2.5". */
export function formatQuantity(value: number): string {
  return String(Number(value.toFixed(3)));
}
