import { PAYMENT_MODES, PaymentMode, PaymentRecord, SavePaymentRequest } from '../types/api';
import { todayInIndia } from './dateUtils';
import { isRealDate } from './validation';

export interface PaymentDraft {
  paymentDate: string;
  amount: string;
  paymentMode: PaymentMode;
  transactionReference: string;
  notes: string;
}

export interface PaymentFormErrors {
  paymentDate?: string;
  amount?: string;
  transactionReference?: string;
  notes?: string;
}

export const paymentMessages = {
  date: 'Enter a real date as yyyy-mm-dd',
  amount: 'Enter an amount above 0 (up to 2 decimals)',
  reference: 'Use at most 100 characters',
  notes: 'Use at most 500 characters',
} as const;

export const MODE_LABELS: Record<PaymentMode, string> = { Cash: 'Cash', Upi: 'UPI', BankTransfer: 'Bank transfer', Cheque: 'Cheque', Card: 'Card', Other: 'Other' };
export const isPaymentMode = (value: string): value is PaymentMode => (PAYMENT_MODES as readonly string[]).includes(value);

const AMOUNT = /^(\d+(\.\d{1,2})?|\.\d{1,2})$/;

/** `suggestedAmount` is the server's outstanding figure, offered as a starting point only. */
export function emptyPaymentDraft(suggestedAmount?: number): PaymentDraft {
  return { paymentDate: todayInIndia(), amount: suggestedAmount && suggestedAmount > 0 ? String(suggestedAmount) : '', paymentMode: 'Cash', transactionReference: '', notes: '' };
}

export function draftFromPayment(p: PaymentRecord): PaymentDraft {
  return { paymentDate: p.paymentDate, amount: String(p.amount), paymentMode: p.paymentMode, transactionReference: p.transactionReference ?? '', notes: p.notes ?? '' };
}

export function validatePayment(draft: PaymentDraft): PaymentFormErrors | null {
  const errors: PaymentFormErrors = {};
  if (!isRealDate(draft.paymentDate.trim())) {
    errors.paymentDate = paymentMessages.date;
  }
  const amount = draft.amount.trim();
  if (!AMOUNT.test(amount) || Number(amount) <= 0) {
    errors.amount = paymentMessages.amount;
  }
  if (draft.transactionReference.trim().length > 100) {
    errors.transactionReference = paymentMessages.reference;
  }
  if (draft.notes.trim().length > 500) {
    errors.notes = paymentMessages.notes;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

const orNull = (value: string) => value.trim() || null;

/** Typed strings -> request. Whether the amount fits what is due is the server's call (it reports the maximum). */
export function toSavePaymentRequest(draft: PaymentDraft): SavePaymentRequest {
  return { paymentDate: draft.paymentDate.trim(), amount: Number(draft.amount.trim()), paymentMode: draft.paymentMode, transactionReference: orNull(draft.transactionReference), notes: orNull(draft.notes) };
}
