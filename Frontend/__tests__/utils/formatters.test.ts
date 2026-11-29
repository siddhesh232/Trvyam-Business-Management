import { addDays, parseApiDate, toApiDate, todayInIndia } from '../../src/utils/dateUtils';
import { formatCurrency, formatDate, formatIndianNumber, formatMobile, getInitials } from '../../src/utils/formatters';

describe('Indian number formatting', () => {
  it.each([
    [0, '0.00'],
    [999.5, '999.50'],
    [1000, '1,000.00'],
    [123456.789, '1,23,456.79'],
    [12345678.9, '1,23,45,678.90'],
    [-1237.31, '-1,237.31'],
  ])('formats %p as %p', (value, expected) => {
    expect(formatIndianNumber(value)).toBe(expected);
  });

  it('prefixes the rupee sign and handles missing values', () => {
    expect(formatCurrency(1237.31)).toBe('₹1,237.31');
    expect(formatCurrency(null)).toBe('-');
    expect(formatIndianNumber(Number.NaN)).toBe('-');
  });
});

describe('date helpers', () => {
  it('formats API dates and date-times', () => {
    expect(formatDate('2026-11-23')).toBe('23 Nov 2026');
    expect(formatDate('2026-01-05T10:20:30Z')).toBe('5 Jan 2026');
    expect(formatDate(null)).toBe('-');
  });

  it('round-trips date-only values without time-zone drift', () => {
    expect(toApiDate(parseApiDate('2026-03-31'))).toBe('2026-03-31');
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
  });

  it('computes the Indian business day (UTC+5:30)', () => {
    expect(todayInIndia(new Date('2026-03-31T19:00:00Z'))).toBe('2026-04-01');
    expect(todayInIndia(new Date('2026-03-31T10:00:00Z'))).toBe('2026-03-31');
  });
});

describe('misc formatters', () => {
  it('formats mobiles and initials', () => {
    expect(formatMobile('9876543210')).toBe('98765 43210');
    expect(getInitials('Asha Patel Kumar')).toBe('AK');
    expect(getInitials('  ')).toBe('?');
  });
});
