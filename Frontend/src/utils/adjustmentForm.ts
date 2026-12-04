import type { AdjustmentDirection, AdjustmentType, CreateAdjustmentRequest } from '../types/api';
import { todayInIndia } from './dateUtils';
import { isRealDate } from './validation';

export interface AdjustmentDraft {
  adjustmentDate: string;
  type: AdjustmentType;
  direction: AdjustmentDirection;
  amount: string;
  description: string;
}

export interface AdjustmentFormErrors {
  adjustmentDate?: string;
  amount?: string;
  description?: string;
}

export const adjustmentMessages = {
  date: 'Enter a real date as yyyy-mm-dd',
  amount: 'Enter an amount above 0 (up to 2 decimals)',
  descriptionRequired: 'Enter a description',
  descriptionLong: 'Use at most 400 characters',
} as const;

export const TYPE_LABELS: Record<AdjustmentType, string> = { OtherIncome: 'Other income', Loss: 'Loss', Adjustment: 'Adjustment' };
export const DIRECTION_LABELS: Record<AdjustmentDirection, string> = { IncreasesProfit: 'Increases profit', DecreasesProfit: 'Decreases profit' };

const AMOUNT = /^(\d+(\.\d{1,2})?|\.\d{1,2})$/;

export const emptyAdjustmentDraft = (): AdjustmentDraft => ({ adjustmentDate: todayInIndia(), type: 'OtherIncome', direction: 'IncreasesProfit', amount: '', description: '' });

/** Other income always increases profit and a loss always decreases it (the server enforces the same); only "Adjustment" is free. */
export const forcedDirection = (type: AdjustmentType): AdjustmentDirection | null => (type === 'OtherIncome' ? 'IncreasesProfit' : type === 'Loss' ? 'DecreasesProfit' : null);

export function withType(draft: AdjustmentDraft, type: AdjustmentType): AdjustmentDraft {
  return { ...draft, type, direction: forcedDirection(type) ?? draft.direction };
}

export function validateAdjustment(draft: AdjustmentDraft): AdjustmentFormErrors | null {
  const errors: AdjustmentFormErrors = {};
  if (!isRealDate(draft.adjustmentDate.trim())) {
    errors.adjustmentDate = adjustmentMessages.date;
  }
  const amount = draft.amount.trim();
  if (!AMOUNT.test(amount) || Number(amount) <= 0) {
    errors.amount = adjustmentMessages.amount;
  }
  const description = draft.description.trim();
  if (description === '') {
    errors.description = adjustmentMessages.descriptionRequired;
  } else if (description.length > 400) {
    errors.description = adjustmentMessages.descriptionLong;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

/** Typed strings -> request. The effect on profit is the server's figure (signedAmount); nothing is added up here. */
export function toCreateAdjustmentRequest(draft: AdjustmentDraft): CreateAdjustmentRequest {
  return { adjustmentDate: draft.adjustmentDate.trim(), type: draft.type, direction: forcedDirection(draft.type) ?? draft.direction, amount: Number(draft.amount.trim()), description: draft.description.trim() };
}
