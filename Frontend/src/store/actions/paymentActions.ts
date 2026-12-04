import { createAsyncThunk } from '@reduxjs/toolkit';
import { paymentService } from '../../services/paymentService';
import type { PaymentHistory, ReversePaymentRequest, SavePaymentRequest } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };
export interface PaymentResult {
  businessId: number;
  saleId: number;
  history: PaymentHistory;
}

export const fetchPayments = createAsyncThunk<PaymentResult, { businessId: number; saleId: number }, Config>('payment/fetch', async ({ businessId, saleId }, { rejectWithValue }) => {
  try {
    return { businessId, saleId, history: await paymentService.history(businessId, saleId) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const recordPayment = createAsyncThunk<PaymentResult, { businessId: number; saleId: number; body: SavePaymentRequest }, Config>('payment/record', async ({ businessId, saleId, body }, { rejectWithValue }) => {
  try {
    return { businessId, saleId, history: await paymentService.record(businessId, saleId, body) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const updatePayment = createAsyncThunk<PaymentResult, { businessId: number; saleId: number; id: number; body: SavePaymentRequest }, Config>('payment/update', async ({ businessId, saleId, id, body }, { rejectWithValue }) => {
  try {
    return { businessId, saleId, history: await paymentService.update(businessId, saleId, id, body) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const reversePayment = createAsyncThunk<PaymentResult, { businessId: number; saleId: number; id: number; body: ReversePaymentRequest }, Config>('payment/reverse', async ({ businessId, saleId, id, body }, { rejectWithValue }) => {
  try {
    return { businessId, saleId, history: await paymentService.reverse(businessId, saleId, id, body) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
