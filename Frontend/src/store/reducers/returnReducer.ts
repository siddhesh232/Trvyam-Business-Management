import { createSlice } from '@reduxjs/toolkit';
import type { SalesReturn } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { createReturn, fetchReturns } from '../actions/returnActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface ReturnEntry {
  items: SalesReturn[];
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface ReturnState {
  /** Keyed by `${businessId}:${saleId}`. */
  bySale: Record<string, ReturnEntry>;
}

export const initialReturnState: ReturnState = { bySale: {} };
export const returnKey = (businessId: number, saleId: number) => `${businessId}:${saleId}`;

const returnSlice = createSlice({
  name: 'return',
  initialState: initialReturnState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchReturns.pending, (state, action) => {
        const key = returnKey(action.meta.arg.businessId, action.meta.arg.saleId);
        const entry = state.bySale[key] ?? { items: [], status: 'loading', error: null };
        entry.status = 'loading';
        entry.error = null;
        state.bySale[key] = entry;
      })
      .addCase(fetchReturns.fulfilled, (state, action) => {
        state.bySale[returnKey(action.payload.businessId, action.payload.saleId)] = { items: action.payload.returns, status: 'succeeded', error: null };
      })
      .addCase(fetchReturns.rejected, (state, action) => {
        const key = returnKey(action.meta.arg.businessId, action.meta.arg.saleId);
        const entry = state.bySale[key] ?? { items: [], status: 'failed', error: null };
        entry.status = 'failed';
        entry.error = action.payload ?? { message: action.error.message ?? '' };
        state.bySale[key] = entry;
      })
      // The server's new return goes on top; the list is refetched when the screen regains focus.
      .addCase(createReturn.fulfilled, (state, action) => {
        const key = returnKey(action.payload.businessId, action.payload.saleId);
        const entry = state.bySale[key] ?? { items: [], status: 'succeeded', error: null };
        entry.items = [action.payload.created, ...entry.items.filter(r => r.id !== action.payload.created.id)];
        state.bySale[key] = entry;
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialReturnState)
      .addCase(changePassword.fulfilled, () => initialReturnState)
      .addCase(sessionExpired, () => initialReturnState);
  },
});

export default returnSlice.reducer;
