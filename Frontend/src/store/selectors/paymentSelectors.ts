import type { RootState } from '../reducers';
import { paymentKey } from '../reducers/paymentReducer';

export const selectPaymentEntry = (businessId: number, saleId: number) => (s: RootState) => s.payment.bySale[paymentKey(businessId, saleId)];
