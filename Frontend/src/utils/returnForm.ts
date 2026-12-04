import type { CreateReturnRequest, SalesItem } from '../types/api';
import { todayInIndia } from './dateUtils';
import { isRealDate } from './validation';

export interface ReturnDraft {
  returnDate: string;
  reason: string;
  /** Typed quantity per sale line id; blank means the line is not returned. */
  quantities: Record<number, string>;
}

export interface ReturnFormErrors {
  returnDate?: string;
  reason?: string;
  items?: string;
  /** Per sale line id. */
  lines?: Record<number, string>;
}

export const returnMessages = {
  date: 'Enter a real date as yyyy-mm-dd',
  reason: 'Use at most 300 characters',
  noItems: 'Enter a quantity for at least one item',
  quantity: 'Quantity must be more than 0 (up to 3 decimals)',
} as const;

const QUANTITY = /^(\d+(\.\d{1,3})?|\.\d{1,3})$/;

export const emptyReturnDraft = (): ReturnDraft => ({ returnDate: todayInIndia(), reason: '', quantities: {} });

export function validateReturn(draft: ReturnDraft, items: SalesItem[]): ReturnFormErrors | null {
  const errors: ReturnFormErrors = {};
  if (!isRealDate(draft.returnDate.trim())) {
    errors.returnDate = returnMessages.date;
  }
  if (draft.reason.trim().length > 300) {
    errors.reason = returnMessages.reason;
  }
  const lines: Record<number, string> = {};
  let entered = 0;
  items.forEach(item => {
    const typed = (draft.quantities[item.id] ?? '').trim();
    if (typed === '') {
      return;
    }
    entered += 1;
    if (!QUANTITY.test(typed) || Number(typed) <= 0) {
      lines[item.id] = returnMessages.quantity;
    }
  });
  if (Object.keys(lines).length > 0) {
    errors.lines = lines;
  } else if (entered === 0) {
    errors.items = returnMessages.noItems;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

/** Typed strings -> request. What is left to return on each line, and the amounts, are the server's call. */
export function toCreateReturnRequest(draft: ReturnDraft, items: SalesItem[]): CreateReturnRequest {
  return {
    returnDate: draft.returnDate.trim(),
    reason: draft.reason.trim() || null,
    items: items.filter(i => (draft.quantities[i.id] ?? '').trim() !== '').map(i => ({ salesOrderItemId: i.id, quantity: Number(draft.quantities[i.id].trim()) })),
  };
}
