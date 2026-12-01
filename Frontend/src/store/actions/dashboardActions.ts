import { createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardService } from '../../services/dashboardService';
import type { BusinessDashboard, ConsolidatedDashboard, DateRange } from '../../types/api';
import { toApiError } from '../../utils/apiClient';
import type { SerializedError } from '../types';

export const fetchConsolidatedDashboard = createAsyncThunk<
  ConsolidatedDashboard,
  { from?: string; to?: string } | undefined,
  { rejectValue: SerializedError }
>('dashboard/fetchConsolidated', async (range, { rejectWithValue }) => {
  try {
    return await dashboardService.consolidated(range ?? {});
  } catch (error) {
    const e = toApiError(error);
    return rejectWithValue({ message: e.message, status: e.status, code: e.code, isNetworkError: e.isNetworkError });
  }
});

export const fetchBusinessDashboard = createAsyncThunk<BusinessDashboard, { businessId: number; range?: DateRange }, { rejectValue: SerializedError }>(
  'dashboard/fetchBusiness',
  async ({ businessId, range }, { rejectWithValue }) => {
    try {
      return await dashboardService.business(businessId, range ?? {});
    } catch (error) {
      const e = toApiError(error);
      return rejectWithValue({ message: e.message, status: e.status, code: e.code, isNetworkError: e.isNetworkError });
    }
  },
);
