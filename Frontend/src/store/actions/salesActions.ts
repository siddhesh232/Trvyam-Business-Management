import { createAsyncThunk } from '@reduxjs/toolkit';
import { salesService, SalesListParams } from '../../services/salesService';
import type { CreateSaleRequest, PagedResult, SalesListItem, SalesOrder, UpdateSaleRequest } from '../../types/api';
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

export const createSale = createAsyncThunk<SalesOrder, { businessId: number; body: CreateSaleRequest }, Config>('sale/create', async ({ businessId, body }, { rejectWithValue }) => {
  try {
    return await salesService.create(businessId, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const updateSale = createAsyncThunk<SalesOrder, { businessId: number; id: number; body: UpdateSaleRequest }, Config>('sale/update', async ({ businessId, id, body }, { rejectWithValue }) => {
  try {
    return await salesService.update(businessId, id, body);
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});

export const deleteSale = createAsyncThunk<{ businessId: number; id: number }, { businessId: number; id: number }, Config>('sale/delete', async ({ businessId, id }, { rejectWithValue }) => {
  try {
    await salesService.remove(businessId, id);
    return { businessId, id };
  } catch (error) {
    return rejectWithValue(serializeError(error));
  }
});
