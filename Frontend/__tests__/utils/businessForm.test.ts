import type { BusinessDetail } from '../../src/types/api';
import { businessToForm, emptyBusinessForm, toCreateBusinessRequest, toUpdateBusinessRequest } from '../../src/utils/businessForm';
import { businessSchema } from '../../src/utils/validation';

const valid = { name: 'Shree Traders', category: 'Retail', description: '', gstNumber: '27AAPFU0939F1ZV', stateCode: '27', addressLine: '', phone: '', email: '' };
const existing: BusinessDetail = { id: 7, name: 'Shree', description: 'd', gstNumber: '27AAPFU0939F1ZV', category: 'Retail', logoUrl: 'https://x.test/l.png', addressLine: 'Pune', stateCode: '27', isActive: true, members: [] };

describe('businessSchema', () => {
  it('accepts a valid business and blank optional fields', () => {
    expect(businessSchema.safeParse(valid).success).toBe(true);
    expect(businessSchema.safeParse({ ...emptyBusinessForm(), name: 'A' }).success).toBe(true);
  });

  it.each([
    ['empty name', { name: ' ' }],
    ['name over 150', { name: 'x'.repeat(151) }],
    ['malformed GSTIN', { gstNumber: '27AAPFU0939F1Z' }],
    ['one-digit state code', { stateCode: '7' }],
    ['letters in state code', { stateCode: 'MH' }],
    ['address over 400', { addressLine: 'x'.repeat(401) }],
    ['bad email', { email: 'not-an-email' }],
    ['phone over 20', { phone: '9'.repeat(21) }],
  ])('rejects %s', (_l, override) => {
    expect(businessSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });

  it('accepts a lowercase GSTIN (it is upper-cased before sending)', () => {
    expect(businessSchema.safeParse({ ...valid, gstNumber: '27aapfu0939f1zv' }).success).toBe(true);
  });
});

describe('business request builders', () => {
  it('turns blanks into null, upper-cases the GSTIN and carries the team', () => {
    expect(toCreateBusinessRequest({ ...valid, gstNumber: '27aapfu0939f1zv', category: ' ', stateCode: '' }, { memberIds: [2], employeeIds: [] })).toEqual({
      name: 'Shree Traders', category: null, description: null, gstNumber: '27AAPFU0939F1ZV', stateCode: null, addressLine: null, phone: null, email: null, logoUrl: null, memberIds: [2], employeeIds: [],
    });
  });

  it('sends the existing logo back on update so the server does not clear it', () => {
    const body = toUpdateBusinessRequest(existing, businessToForm(existing), false);
    expect(body.logoUrl).toBe('https://x.test/l.png');
    expect(body.isActive).toBe(false);
    expect(body.name).toBe('Shree');
  });
});
