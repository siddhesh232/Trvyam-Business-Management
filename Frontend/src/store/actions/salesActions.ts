import { createAsyncThunk } from '@reduxjs/toolkit';
import { salesService, SalesListParams } from '../../services/salesService';
import type { PagedResult, SalesListItem, SalesOrder } from '../../types/api';
import type { SerializedError } from '../types';
import { serializeError } from './serializeError';

type Config = { rejectValue: SerializedError };

export const fetchSales = createAsyncThunk<PagedResult<SalesListItem>, { businessId: number } & SalesListParams, Config>('sale/fetchList', async ({ businessId, ...params }, { rejectWithValue }) => {
  try {
    return await salesService.list(businessId, params);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const fetchSale = createAsyncThunk<SalesOrder, { businessId: number; id: number }, Config>('sale/fetchOne', async ({ businessId, id }, { rejectWithValue }) => {
  try {
    return await salesService.get(businessId, id);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
