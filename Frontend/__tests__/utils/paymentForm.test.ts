import type { PaymentRecord } from '../../src/types/api';
import { draftFromPayment, emptyPaymentDraft, toSavePaymentRequest, validatePayment } from '../../src/utils/paymentForm';

const base = { ...emptyPaymentDraft(), paymentDate: '2026-11-21', amount: '500' };

describe('emptyPaymentDraft', () => {
  it('suggests the server\'s outstanding figure, and nothing when there is none', () => {
    expect(emptyPaymentDraft(680).amount).toBe('680');
    expect(emptyPaymentDraft(0).amount).toBe('');
    expect(emptyPaymentDraft().amount).toBe('');
    expect(emptyPaymentDraft().paymentMode).toBe('Cash');
  });
});

describe('validatePayment', () => {
  it('accepts a normal payment', () => {
    expect(validatePayment(base)).toBeNull();
  });

  it.each([['', true], ['0', true], ['0.00', true], ['-5', true], ['abc', true], ['10.123', true], ['1.', true], ['10', false], ['10.5', false], ['.5', false], ['0.01', false]])('amount %j invalid=%s', (amount, invalid) => {
    expect(Boolean(validatePayment({ ...base, amount })?.amount)).toBe(invalid);
  });

  it('needs a real date', () => {
    expect(validatePayment({ ...base, paymentDate: '2026-02-30' })?.paymentDate).toBeTruthy();
    expect(validatePayment({ ...base, paymentDate: '21/11/2026' })?.paymentDate).toBeTruthy();
  });

  it('limits reference and notes like the server', () => {
    expect(validatePayment({ ...base, transactionReference: 'x'.repeat(101) })?.transactionReference).toBeTruthy();
    expect(validatePayment({ ...base, transactionReference: 'x'.repeat(100) })).toBeNull();
    expect(validatePayment({ ...base, notes: 'x'.repeat(501) })?.notes).toBeTruthy();
  });
});

describe('request', () => {
  it('converts typed strings and turns blanks into null', () => {
    expect(toSavePaymentRequest({ ...base, amount: ' 250.50 ', paymentMode: 'Upi', transactionReference: '  UTR123 ', notes: '   ' })).toEqual({ paymentDate: '2026-11-21', amount: 250.5, paymentMode: 'Upi', transactionReference: 'UTR123', notes: null });
  });

  it('fills the edit form from a saved payment', () => {
    const p = { id: 1, paymentDate: '2026-11-20', amount: 300, paymentMode: 'Cheque', transactionReference: null, notes: 'Part' } as PaymentRecord;
    expect(draftFromPayment(p)).toEqual({ paymentDate: '2026-11-20', amount: '300', paymentMode: 'Cheque', transactionReference: '', notes: 'Part' });
  });
});
