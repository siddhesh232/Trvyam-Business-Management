import { formatDateTimeIst } from '../../src/utils/formatters';
import { prettyAuditValues, validFilterDate } from '../../src/utils/auditValues';

describe('audit helpers', () => {
  it('indents JSON values and leaves other text alone, never throwing', () => {
    expect(prettyAuditValues('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(prettyAuditValues('not json {')).toBe('not json {');
    expect(prettyAuditValues(null)).toBeNull();
    expect(prettyAuditValues('   ')).toBeNull();
  });

  it('only accepts a complete, real yyyy-mm-dd filter date', () => {
    expect(validFilterDate('2026-12-02')).toBe('2026-12-02');
    expect(validFilterDate(' 2026-12-02 ')).toBe('2026-12-02');
    for (const bad of ['', '2026-12', '2026-1-2', '2026-02-30', '2026-13-01', 'abc']) {
      expect(validFilterDate(bad)).toBeUndefined();
    }
  });

  it('shows a UTC time in India time with am/pm, across midnight too', () => {
    expect(formatDateTimeIst('2026-12-05T09:35:00Z')).toBe('5 Dec 2026, 3:05 pm');
    expect(formatDateTimeIst('2026-12-05T18:45:00Z')).toBe('6 Dec 2026, 12:15 am');
    expect(formatDateTimeIst('2026-12-05T06:30:00')).toBe('5 Dec 2026, 12:00 pm');
    expect(formatDateTimeIst(null)).toBe('-');
    expect(formatDateTimeIst('nonsense')).toBe('nonsense');
  });
});
