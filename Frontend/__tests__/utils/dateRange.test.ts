import { rangeForPreset } from '../../src/utils/dateUtils';
import { formatQuantity } from '../../src/utils/formatters';

describe('rangeForPreset (Indian business day)', () => {
  const now = new Date('2026-11-23T10:00:00Z');

  it('sends no filter for "all time"', () => {
    expect(rangeForPreset('all', now)).toEqual({});
  });

  it('starts "this month" on the first day and ends today', () => {
    expect(rangeForPreset('month', now)).toEqual({ from: '2026-11-01', to: '2026-11-23' });
  });

  it('covers exactly 30 days including today', () => {
    expect(rangeForPreset('last30', now)).toEqual({ from: '2026-10-25', to: '2026-11-23' });
  });

  it('uses India time around midnight UTC (19:00 UTC is already the next day in India)', () => {
    expect(rangeForPreset('month', new Date('2026-11-30T19:00:00Z'))).toEqual({ from: '2026-12-01', to: '2026-12-01' });
  });
});

describe('formatQuantity', () => {
  it.each([[2, '2'], [2.5, '2.5'], [0.125, '0.125'], [3.0004, '3']])('%p -> %p', (value, expected) => {
    expect(formatQuantity(value)).toBe(expected);
  });
});
