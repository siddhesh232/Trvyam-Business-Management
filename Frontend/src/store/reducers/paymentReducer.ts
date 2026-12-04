import { createSlice } from '@reduxjs/toolkit';
import type { PaymentHistory } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { fetchPayments, recordPayment, reversePayment, updatePayment } from '../actions/paymentActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface PaymentEntry {
  history: PaymentHistory | null;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface PaymentState {
  /** Keyed by `${businessId}:${saleId}`. */
  bySale: Record<string, PaymentEntry>;
}

export const initialPaymentState: PaymentState = { bySale: {} };
export const paymentKey = (businessId: number, saleId: number) => `${businessId}:${saleId}`;

const paymentSlice = createSlice({
  name: 'payment',
  initialState: initialPaymentState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchPayments.pending, (state, action) => {
        const key = paymentKey(action.meta.arg.businessId, action.meta.arg.saleId);
        const entry = state.bySale[key] ?? { history: null, status: 'loading', error: null };
        entry.status = 'loading';
        entry.error = null;
        state.bySale[key] = entry;
      })
      .addCase(fetchPayments.rejected, (state, action) => {
        const key = paymentKey(action.meta.arg.businessId, action.meta.arg.saleId);
        const entry = state.bySale[key] ?? { history: null, status: 'failed', error: null };
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.bySale[key] = entry;
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialPaymentState)
      .addCase(changePassword.fulfilled, () => initialPaymentState)
      .addCase(sessionExpired, () => initialPaymentState)
      // Every successful call returns the whole history, so it simply replaces what is cached.
      .addMatcher(
        action => [fetchPayments.fulfilled.type, recordPayment.fulfilled.type, updatePayment.fulfilled.type, reversePayment.fulfilled.type].includes(action.type),
        (state, action: ReturnType<typeof fetchPayments.fulfilled>) => {
          const { businessId, saleId, history } = action.payload;
          state.bySale[paymentKey(businessId, saleId)] = { history, status: 'succeeded', error: null };
        },
      );
  },
});

export default paymentSlice.reducer;
