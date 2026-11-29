import { changePasswordSchema, loginSchema, passwordSchema, resetPasswordSchema } from '../../src/utils/validation';

describe('password policy (mirrors the server)', () => {
  it.each([
    ['short1', 'at least 10'],
    ['onlyletterslong', 'digit'],
    ['1234567890123', 'letter'],
  ])('rejects %s', (value, hint) => {
    const result = passwordSchema.safeParse(value);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain(hint);
  });

  it('accepts a compliant password', () => {
    expect(passwordSchema.safeParse('Valid-Pass-12345').success).toBe(true);
  });
});

describe('loginSchema', () => {
  it('requires both fields', () => {
    const result = loginSchema.safeParse({ username: '  ', password: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map(i => i.path[0]).sort()).toEqual(['password', 'username']);
  });
});

describe('resetPasswordSchema', () => {
  const base = { identifier: 'admin', temporaryPassword: 'Tmp123abc', newPassword: 'Brand-New-Pass-77', confirmPassword: 'Brand-New-Pass-77' };

  it('accepts matching strong passwords', () => {
    expect(resetPasswordSchema.safeParse(base).success).toBe(true);
  });

  it('flags a confirmation mismatch on the confirm field', () => {
    const result = resetPasswordSchema.safeParse({ ...base, confirmPassword: 'different-Pass-1' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['confirmPassword']);
  });
});

describe('changePasswordSchema', () => {
  it('requires the new password to differ from the current one', () => {
    const result = changePasswordSchema.safeParse({ currentPassword: 'Same-Pass-12345', newPassword: 'Same-Pass-12345', confirmPassword: 'Same-Pass-12345' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['newPassword']);
  });
});
