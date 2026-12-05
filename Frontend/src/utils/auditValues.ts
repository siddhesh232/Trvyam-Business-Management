/** Old / new values arrive as JSON text. Show them indented when they parse, otherwise as they are; never throw. */
export function prettyAuditValues(raw: string | null | undefined): string | null {
  if (raw == null || raw.trim() === '') {
    return null;
  }
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

/** Only a real yyyy-mm-dd date is sent as a filter; anything half-typed is ignored until it is complete. */
export function validFilterDate(value: string): string | undefined {
  const v = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    return undefined;
  }
  const [y, m, d] = v.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? v : undefined;
}
