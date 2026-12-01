import { createAsyncThunk } from '@reduxjs/toolkit';
import { businessService, BusinessListParams } from '../../services/businessService';
import type { BusinessDetail, BusinessListItem, MyPermissions, PagedResult } from '../../types/api';
import { toApiError } from '../../utils/apiClient';
import type { SerializedError } from '../types';

type Config = { rejectValue: SerializedError };
const ser = (error: unknown): SerializedError => {
  const e = toApiError(error);
  return { message: e.message, status: e.status, code: e.code, isNetworkError: e.isNetworkError };
};

export const fetchBusinesses = createAsyncThunk<PagedResult<BusinessListItem>, BusinessListParams | undefined, Config>(
  'business/fetchList',
  async (params, { rejectWithValue }) => {
    try {
      return await businessService.list(params ?? {});
    } catch (error) {
      return rejectWithValue(ser(error));
    }
  },
);

/** Loads what the caller may do in a business (drives UI visibility; the server re-checks every action). */
export const fetchPermissions = createAsyncThunk<MyPermissions, number, Config>('business/fetchPermissions', async (businessId, { rejectWithValue }) => {
  try {
    return await businessService.myPermissions(businessId);
  } catch (error) {
    return rejectWithValue(ser(error));
  }
});

export const fetchBusinessDetail = createAsyncThunk<BusinessDetail, number, Config>('business/fetchDetail', async (businessId, { rejectWithValue }) => {
  try {
    return await businessService.get(businessId);
  } catch (error) {
    return rejectWithValue(ser(error));
  }
});
