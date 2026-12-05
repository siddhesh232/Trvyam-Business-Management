import { createSlice } from '@reduxjs/toolkit';
import type { AuditLogEntry } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { fetchAuditLogs } from '../actions/auditActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface AuditState {
  items: AuditLogEntry[];
  total: number;
  page: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
  /** The newest request; a slower, older response (an earlier filter) is ignored. */
  latestRequestId: string | null;
}

export const initialAuditState: AuditState = { items: [], total: 0, page: 0, status: 'idle', error: null, latestRequestId: null };

const auditSlice = createSlice({
  name: 'audit',
  initialState: initialAuditState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchAuditLogs.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.latestRequestId = action.meta.requestId;
      })
      .addCase(fetchAuditLogs.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.latestRequestId) {
          return;
        }
        const { items, page, total } = action.payload;
        // A new filter starts at page 1 and replaces the list; later pages are appended without duplicates.
        state.items = page > 1 ? [...state.items, ...items.filter(n => !state.items.some(o => o.id === n.id))] : items;
        state.total = total;
        state.page = page;
        state.status = 'succeeded';
      })
      .addCase(fetchAuditLogs.rejected, (state, action) => {
        if (action.meta.requestId !== state.latestRequestId) {
          return;
        }
        state.status = 'failed';
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialAuditState)
      .addCase(changePassword.fulfilled, () => initialAuditState)
      .addCase(sessionExpired, () => initialAuditState);
  },
});

export default auditSlice.reducer;
