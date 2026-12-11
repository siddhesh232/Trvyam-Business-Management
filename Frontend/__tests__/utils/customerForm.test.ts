import type { Customer } from '../../src/types/api';
import { customerToForm, emptyCustomerForm, toResolveRequest, toUpdateCustomerRequest } from '../../src/utils/customerForm';
import { customerSchema } from '../../src/utils/validation';

const messageFor = (mode: 'add' | 'edit', values: object, field: string) => customerSchema(mode).safeParse(values).error?.issues.find(i => i.path[0] === field)?.message;
const base = { ...emptyCustomerForm(), mobile: '98765 43210' };

describe('customerSchema', () => {
  it('add: needs only a valid mobile; the name is optional (the server asks for it for a new number)', () => {
    expect(customerSchema('add').safeParse(base).success).toBe(true);
    expect(messageFor('add', { ...base, mobile: '12345' }, 'mobile')).toBe('Enter a valid mobile number (10-15 digits)');
    expect(messageFor('add', { ...base, mobile: '' }, 'mobile')).toBeTruthy();
  });

  it('edit: needs a name and ignores the (fixed) mobile', () => {
    expect(messageFor('edit', { ...base, mobile: '', name: '' }, 'name')).toBe('This field is required');
    expect(customerSchema('edit').safeParse({ ...base, mobile: '', name: 'Ravi' }).success).toBe(true);
  });

  it('checks the GSTIN shape and state code but accepts them empty', () => {
    expect(customerSchema('add').safeParse({ ...base, gstin: '27ABCDE1234F1Z5', stateCode: '27' }).success).toBe(true);
    expect(messageFor('add', { ...base, gstin: 'NOT-A-GSTIN' }, 'gstin')).toBe('Enter a valid 15-character GSTIN');
    expect(messageFor('add', { ...base, stateCode: '2' }, 'stateCode')).toBeTruthy();
  });
});

describe('customer form mapping', () => {
  const customer: Customer = { id: 5, mobile: '9876543210', name: 'Ravi', address: null, stateCode: null, gstin: null, createdAt: '2026-11-01T00:00:00Z', businessIds: [7] };

  it('prefills with empty strings for missing optionals', () => {
    expect(customerToForm(customer)).toEqual({ mobile: '9876543210', name: 'Ravi', address: '', gstin: '', stateCode: '', dateOfBirth: '' });
    expect(customerToForm({ ...customer, dateOfBirth: '1990-05-17' }).dateOfBirth).toBe('17-05-1990');
  });

  it('builds the resolve request: blanks become null, GSTIN is upper-cased, mobile is sent as typed', () => {
    expect(toResolveRequest({ mobile: ' 98765 43210 ', name: ' ', address: '', gstin: '27abcde1234f1z5', stateCode: '', dateOfBirth: '17-05-1990' })).toEqual({ mobile: '98765 43210', name: null, address: null, stateCode: null, gstin: '27ABCDE1234F1Z5', dateOfBirth: '1990-05-17' });
  });

  it('builds the update request without a mobile', () => {
    expect(toUpdateCustomerRequest({ mobile: '9876543210', name: ' Ravi K ', address: '12 Market Rd', gstin: '', stateCode: '27', dateOfBirth: '' })).toEqual({ name: 'Ravi K', address: '12 Market Rd', stateCode: '27', gstin: null, dateOfBirth: null });
  });
});
