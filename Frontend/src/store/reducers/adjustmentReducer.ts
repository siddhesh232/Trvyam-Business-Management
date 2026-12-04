import { createSlice } from '@reduxjs/toolkit';
import type { Adjustment } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { createAdjustment, deleteAdjustment, fetchAdjustments } from '../actions/adjustmentActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface AdjustmentListEntry {
  items: Adjustment[];
  total: number;
  page: number;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface AdjustmentState {
  byBusiness: Record<number, AdjustmentListEntry>;
}

export const initialAdjustmentState: AdjustmentState = { byBusiness: {} };
const emptyList = (): AdjustmentListEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });

const adjustmentSlice = createSlice({
  name: 'adjustment',
  initialState: initialAdjustmentState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchAdjustments.pending, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'loading';
        entry.error = null;
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchAdjustments.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        const { items, page, total } = action.payload;
        entry.items = page > 1 ? [...entry.items, ...items.filter(n => !entry.items.some(o => o.id === n.id))] : items;
        entry.total = total;
        entry.page = page;
        entry.status = 'succeeded';
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchAdjustments.rejected, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      // The list is ordered by the server: a new row appears when the list refetches on focus.
      .addCase(createAdjustment.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.payload.businessId];
        if (entry) {
          entry.items = [action.payload, ...entry.items.filter(a => a.id !== action.payload.id)];
          entry.total += 1;
        }
      })
      .addCase(deleteAdjustment.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.payload.businessId];
        if (entry && entry.items.some(a => a.id === action.payload.id)) {
          entry.items = entry.items.filter(a => a.id !== action.payload.id);
          entry.total = Math.max(0, entry.total - 1);
        }
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialAdjustmentState)
      .addCase(changePassword.fulfilled, () => initialAdjustmentState)
      .addCase(sessionExpired, () => initialAdjustmentState);
  },
});

export default adjustmentSlice.reducer;
