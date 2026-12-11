/** Date of birth is typed as DD-MM-YYYY and sent to the server as YYYY-MM-DD. */
const TYPED = /^(\d{2})-(\d{2})-(\d{4})$/;

/** True for '' (not given) or a real calendar date from 1900 up to today. */
export function isValidDobText(text: string, today: Date = new Date()): boolean {
  const value = text.trim();
  if (value === '') {
    return true;
  }
  const m = TYPED.exec(value);
  if (!m) {
    return false;
  }
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return real && year >= 1900 && date.getTime() <= todayUtc;
}

/** '17-05-1990' -> '1990-05-17'; blank -> null. Call only after isValidDobText. */
export function dobTextToIso(text: string): string | null {
  const m = TYPED.exec(text.trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** '1990-05-17' -> '17-05-1990'; null -> ''. */
export function isoToDobText(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}
