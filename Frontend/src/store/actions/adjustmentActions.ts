import { createAsyncThunk } from '@reduxjs/toolkit';
import { adjustmentService, AdjustmentListParams } from '../../services/adjustmentService';
import type { Adjustment, CreateAdjustmentRequest, PagedResult } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const fetchAdjustments = createAsyncThunk<PagedResult<Adjustment>, { businessId: number } & AdjustmentListParams, Config>('adjustment/fetchList', async ({ businessId, ...params }, { rejectWithValue }) => {
  try {
    return await adjustmentService.list(businessId, params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const createAdjustment = createAsyncThunk<Adjustment, { businessId: number; body: CreateAdjustmentRequest }, Config>('adjustment/create', async ({ businessId, body }, { rejectWithValue }) => {
  try {
    return await adjustmentService.create(businessId, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const deleteAdjustment = createAsyncThunk<{ businessId: number; id: number }, { businessId: number; id: number }, Config>('adjustment/delete', async ({ businessId, id }, { rejectWithValue }) => {
  try {
    await adjustmentService.remove(businessId, id);
    return { businessId, id };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
