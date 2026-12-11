import { dobTextToIso, isoToDobText, isValidDobText } from '../../src/utils/dateOfBirth';

describe('date of birth helpers', () => {
  const today = new Date(2026, 11, 12);
  it('accepts blank and real past dates', () => {
    expect(isValidDobText('', today)).toBe(true);
    expect(isValidDobText('17-05-1990', today)).toBe(true);
    expect(isValidDobText('29-02-2024', today)).toBe(true);
  });
  it.each(['1990-05-17', '31-02-2020', '32-01-2000', '12-12-2027', '01-01-1850', '1-1-2000', 'abc'])('rejects %s', text => {
    expect(isValidDobText(text, today)).toBe(false);
  });
  it('converts between typed and API formats', () => {
    expect(dobTextToIso('17-05-1990')).toBe('1990-05-17');
    expect(dobTextToIso('')).toBeNull();
    expect(isoToDobText('1990-05-17')).toBe('17-05-1990');
    expect(isoToDobText(null)).toBe('');
  });
});
