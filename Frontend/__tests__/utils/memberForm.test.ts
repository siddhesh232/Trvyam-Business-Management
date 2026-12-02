import type { Member } from '../../src/types/api';
import { emptyMemberForm, memberToForm, toCreateMemberRequest, toggleId, toUpdateMemberRequest } from '../../src/utils/memberForm';
import { memberSchema, setMemberPasswordSchema } from '../../src/utils/validation';

const valid = { name: 'Asha Member', username: 'asha.m', mobile: '98765 43210', email: '', password: 'Secret12345' };
const existing: Member = { id: 2, name: 'Asha', username: 'asha', role: 'Member', mobile: '9876543210', email: 'a@x.test', dateOfBirth: '1995-04-01', avatarUrl: 'https://x.test/a.png', isActive: true, businessIds: [7] };

describe('memberSchema', () => {
  it('accepts a valid new member (email optional, spaces in mobile allowed)', () => {
    expect(memberSchema('create').safeParse(valid).success).toBe(true);
  });

  it.each([
    ['short username', { username: 'ab' }],
    ['username with a space', { username: 'as ha' }],
    ['weak password (no digit)', { password: 'OnlyLettersHere' }],
    ['short password', { password: 'a1' }],
    ['short mobile', { mobile: '12345' }],
    ['invalid email', { email: 'not-an-email' }],
    ['empty name', { name: ' ' }],
  ])('rejects %s on create', (_l, override) => {
    expect(memberSchema('create').safeParse({ ...valid, ...override }).success).toBe(false);
  });

  it('does not require username or password when editing', () => {
    expect(memberSchema('edit').safeParse({ ...valid, username: '', password: '' }).success).toBe(true);
  });

  it('reports the failing field so the form can show it', () => {
    const result = memberSchema('create').safeParse({ ...valid, username: 'a' });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0].path).toEqual(['username']);
  });
});

describe('setMemberPasswordSchema', () => {
  it('requires the policy and a matching confirmation', () => {
    expect(setMemberPasswordSchema.safeParse({ newPassword: 'Another12345', confirmPassword: 'Another12345' }).success).toBe(true);
    expect(setMemberPasswordSchema.safeParse({ newPassword: 'Another12345', confirmPassword: 'different' }).success).toBe(false);
    expect(setMemberPasswordSchema.safeParse({ newPassword: 'short1', confirmPassword: 'short1' }).success).toBe(false);
  });
});

describe('member form helpers', () => {
  it('builds the create request', () => {
    expect(toCreateMemberRequest({ ...valid, name: ' Asha ' }, { role: 'Employee', businessIds: [1, 2] })).toEqual({
      role: 'Employee', name: 'Asha', username: 'asha.m', mobile: '98765 43210', email: null, password: 'Secret12345', businessIds: [1, 2],
    });
  });

  it('sends unchanged date of birth and avatar back on update so the server does not clear them', () => {
    expect(toUpdateMemberRequest(existing, { ...memberToForm(existing), name: 'Asha K' }, { isActive: false, businessIds: [7, 8] })).toEqual({
      name: 'Asha K', mobile: '9876543210', email: 'a@x.test', dateOfBirth: '1995-04-01', avatarUrl: 'https://x.test/a.png', isActive: false, businessIds: [7, 8],
    });
  });

  it('starts empty and toggles business ids', () => {
    expect(emptyMemberForm()).toEqual({ name: '', username: '', mobile: '', email: '', password: '' });
    expect(toggleId([1, 2], 2)).toEqual([1]);
    expect(toggleId([1], 3)).toEqual([1, 3]);
  });
});
