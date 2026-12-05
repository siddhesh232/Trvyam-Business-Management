import { profileToForm, toUpdateProfileRequest } from '../../src/utils/profileForm';
import { profileSchema } from '../../src/utils/validation';
import { adminUser } from '../../test-utils/renderWithProviders';

const ok = { name: 'Site Admin', mobile: '90000 00000', email: 'admin@example.test', avatarUrl: '' };
const errorsOf = (values: object) => {
  const r = profileSchema.safeParse({ ...ok, ...values });
  // The form shows the first message for a field.
  const first: Record<string, string> = {};
  if (!r.success) {
    r.error.issues.forEach(i => {
      first[String(i.path[0])] ??= i.message;
    });
  }
  return first;
};

describe('profile form', () => {
  it('starts from the signed-in user, with blanks for what is missing', () => {
    expect(profileToForm(adminUser)).toEqual({ name: 'Site Admin', mobile: '9000000000', email: 'admin@example.test', avatarUrl: '' });
    expect(profileToForm({ ...adminUser, email: null, avatarUrl: 'https://x.test/a.png' })).toMatchObject({ email: '', avatarUrl: 'https://x.test/a.png' });
  });

  it('accepts a valid form, with or without a photo link', () => {
    expect(errorsOf({})).toEqual({});
    expect(errorsOf({ avatarUrl: 'https://img.example.test/me.png' })).toEqual({});
  });

  it('needs a name of at most 120 characters', () => {
    expect(errorsOf({ name: '  ' }).name).toBe('This field is required');
    expect(errorsOf({ name: 'x'.repeat(121) }).name).toBe('Use at most 120 characters');
  });

  it('needs 10 to 15 digits for the mobile number', () => {
    expect(errorsOf({ mobile: '12345' }).mobile).toBe('Enter a valid mobile number (10-15 digits)');
    expect(errorsOf({ mobile: '+91 98765 43210' })).toEqual({});
  });

  it('needs a real email (the server requires one here)', () => {
    expect(errorsOf({ email: '' }).email).toBe('This field is required');
    expect(errorsOf({ email: 'not-an-email' }).email).toBe('Enter a valid email address');
  });

  it('allows only an https photo link', () => {
    for (const bad of ['http://x.test/a.png', 'ftp://x.test', `${'java'}script:alert(1)`, 'https://']) {
      expect(errorsOf({ avatarUrl: bad }).avatarUrl).toBe('Enter a link starting with https://');
    }
  });

  it('sends trimmed values and null for a blank photo link', () => {
    expect(toUpdateProfileRequest({ name: ' Site Admin ', mobile: ' 9000000000 ', email: ' a@b.test ', avatarUrl: '  ' })).toEqual({ name: 'Site Admin', mobile: '9000000000', email: 'a@b.test', avatarUrl: null });
    expect(toUpdateProfileRequest({ ...ok, avatarUrl: ' https://x.test/a.png ' }).avatarUrl).toBe('https://x.test/a.png');
  });
});
