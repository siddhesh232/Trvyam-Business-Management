import type { Expense, SaveExpenseRequest } from '../types/api';
import type { ExpenseFormValues } from './validation';
import { todayInIndia } from './dateUtils';

/** Defaults for the add form (today's business date in India, GST not claimable until the user says so). */
export function emptyExpenseForm(): ExpenseFormValues {
  return { expenseDate: todayInIndia(), name: '', quantity: '1', unitPrice: '', inputGstAmount: '0' };
}

export function expenseToForm(expense: Expense): ExpenseFormValues {
  return {
    expenseDate: expense.expenseDate,
    name: expense.name,
    quantity: String(expense.quantity),
    unitPrice: String(expense.unitPrice),
    inputGstAmount: String(expense.inputGstAmount),
  };
}

/**
 * Typed strings -> request body. This only converts what the user typed; the server computes the total and owns all
 * money rules (validation already limited decimals to 3 for quantity and 2 for amounts).
 */
export function toSaveExpenseRequest(values: ExpenseFormValues, options: { isInputGstEligible: boolean; purchasedByUserId?: number | null }): SaveExpenseRequest {
  return {
    expenseDate: values.expenseDate.trim(),
    name: values.name.trim(),
    quantity: Number(values.quantity),
    unitPrice: Number(values.unitPrice),
    inputGstAmount: Number(values.inputGstAmount),
    isInputGstEligible: options.isInputGstEligible,
    purchasedByUserId: options.purchasedByUserId ?? null,
  };
}

/** Server field errors use PascalCase property names ("UnitPrice"); the form uses camelCase. */
export function fieldErrorFor(fieldErrors: Record<string, string[]> | null | undefined, field: string): string | undefined {
  if (!fieldErrors) {
    return undefined;
  }
  const key = Object.keys(fieldErrors).find(k => k.toLowerCase() === field.toLowerCase());
  return key ? fieldErrors[key][0] : undefined;
}
