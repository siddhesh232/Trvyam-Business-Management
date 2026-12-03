import { createSlice } from '@reduxjs/toolkit';
import type { SalesListItem, SalesOrder } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { fetchSale, fetchSales } from '../actions/salesActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface SaleListEntry {
  items: SalesListItem[];
  total: number;
  page: number;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface SaleDetailEntry {
  order: SalesOrder | null;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface SaleState {
  byBusiness: Record<number, SaleListEntry>;
  /** Keyed by `${businessId}:${saleId}`. */
  details: Record<string, SaleDetailEntry>;
}

export const initialSaleState: SaleState = { byBusiness: {}, details: {} };

export const saleKey = (businessId: number, id: number) => `${businessId}:${id}`;
const emptyList = (): SaleListEntry => ({ items: [], total: 0, page: 0, status: 'loading', error: null });

const saleSlice = createSlice({
  name: 'sale',
  initialState: initialSaleState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchSales.pending, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'loading';
        entry.error = null;
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchSales.fulfilled, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        const { items, page, total } = action.payload;
        entry.items = page > 1 ? [...entry.items, ...items.filter(n => !entry.items.some(o => o.id === n.id))] : items;
        entry.total = total;
        entry.page = page;
        entry.status = 'succeeded';
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchSales.rejected, (state, action) => {
        const entry = state.byBusiness[action.meta.arg.businessId] ?? emptyList();
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.byBusiness[action.meta.arg.businessId] = entry;
      })
      .addCase(fetchSale.pending, (state, action) => {
        const key = saleKey(action.meta.arg.businessId, action.meta.arg.id);
        const entry = state.details[key] ?? { order: null, status: 'loading', error: null };
        entry.status = 'loading';
        entry.error = null;
        state.details[key] = entry;
      })
      .addCase(fetchSale.fulfilled, (state, action) => {
        state.details[saleKey(action.meta.arg.businessId, action.meta.arg.id)] = { order: action.payload, status: 'succeeded', error: null };
      })
      .addCase(fetchSale.rejected, (state, action) => {
        const key = saleKey(action.meta.arg.businessId, action.meta.arg.id);
        const entry = state.details[key] ?? { order: null, status: 'failed', error: null };
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.details[key] = entry;
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialSaleState)
      .addCase(changePassword.fulfilled, () => initialSaleState)
      .addCase(sessionExpired, () => initialSaleState);
  },
});

export default saleSlice.reducer;
