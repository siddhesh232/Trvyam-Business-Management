import { emptyExpenseForm, expenseToForm, fieldErrorFor, toSaveExpenseRequest } from '../../src/utils/expenseForm';
import { expenseSchema } from '../../src/utils/validation';
import type { Expense } from '../../src/types/api';

const valid = { expenseDate: '2026-11-22', name: 'Stock', quantity: '2.5', unitPrice: '236.00', inputGstAmount: '36.00' };

describe('expenseSchema', () => {
  it('accepts a valid expense', () => {
    expect(expenseSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['empty name', { name: '   ' }],
    ['name over 200 characters', { name: 'x'.repeat(201) }],
    ['impossible date', { expenseDate: '2026-02-31' }],
    ['wrong date format', { expenseDate: '22/11/2026' }],
    ['zero quantity', { quantity: '0' }],
    ['quantity with 4 decimals', { quantity: '1.2345' }],
    ['negative price', { unitPrice: '-5' }],
    ['price with 3 decimals', { unitPrice: '10.123' }],
    ['non-numeric GST', { inputGstAmount: 'abc' }],
  ])('rejects %s', (_label, override) => {
    expect(expenseSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });

  it('allows a zero unit price and zero GST', () => {
    expect(expenseSchema.safeParse({ ...valid, unitPrice: '0', inputGstAmount: '0' }).success).toBe(true);
  });
});

describe('expense form helpers', () => {
  it('defaults the add form to quantity 1 and no GST', () => {
    const form = emptyExpenseForm();
    expect(form).toMatchObject({ name: '', quantity: '1', unitPrice: '', inputGstAmount: '0' });
    expect(form.expenseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('converts typed strings to the request without computing any totals', () => {
    expect(toSaveExpenseRequest({ ...valid, name: '  Stock  ' }, { isInputGstEligible: true, purchasedByUserId: 3 })).toEqual({
      expenseDate: '2026-11-22', name: 'Stock', quantity: 2.5, unitPrice: 236, inputGstAmount: 36, isInputGstEligible: true, purchasedByUserId: 3,
    });
  });

  it('sends null (server decides) when no purchaser is chosen', () => {
    expect(toSaveExpenseRequest(valid, { isInputGstEligible: false }).purchasedByUserId).toBeNull();
  });

  it('pre-fills the edit form from a saved expense', () => {
    const expense = { id: 1, businessId: 7, expenseDate: '2026-11-22', name: 'Stock', quantity: 2, unitPrice: 295, inputGstAmount: 90 } as Expense;
    expect(expenseToForm(expense)).toEqual({ expenseDate: '2026-11-22', name: 'Stock', quantity: '2', unitPrice: '295', inputGstAmount: '90' });
  });

  it('matches server PascalCase field errors to camelCase form fields', () => {
    expect(fieldErrorFor({ UnitPrice: ['Too many decimals'] }, 'unitPrice')).toBe('Too many decimals');
    expect(fieldErrorFor({ Name: ['Required'] }, 'unitPrice')).toBeUndefined();
    expect(fieldErrorFor(null, 'name')).toBeUndefined();
  });
});
