import { createAsyncThunk } from '@reduxjs/toolkit';
import { returnService } from '../../services/returnService';
import type { CreateReturnRequest, SalesReturn } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };
export interface ReturnsResult {
  businessId: number;
  saleId: number;
  returns: SalesReturn[];
}

export const fetchReturns = createAsyncThunk<ReturnsResult, { businessId: number; saleId: number }, Config>('return/fetch', async ({ businessId, saleId }, { rejectWithValue }) => {
  try {
    return { businessId, saleId, returns: await returnService.list(businessId, saleId) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const createReturn = createAsyncThunk<{ businessId: number; saleId: number; created: SalesReturn }, { businessId: number; saleId: number; body: CreateReturnRequest }, Config>('return/create', async ({ businessId, saleId, body }, { rejectWithValue }) => {
  try {
    return { businessId, saleId, created: await returnService.create(businessId, saleId, body) };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
