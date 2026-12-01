import { createSlice } from '@reduxjs/toolkit';
import type { BusinessDashboard, ConsolidatedDashboard } from '../../types/api';
import { fetchBusinessDashboard, fetchConsolidatedDashboard } from '../actions/dashboardActions';
import { changePassword, logout } from '../actions/authActions';
import { sessionExpired } from './authReducer';
import type { SerializedError } from '../types';

export interface BusinessDashboardEntry {
  data: BusinessDashboard | null;
  status: 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export interface DashboardState {
  byBusiness: Record<number, BusinessDashboardEntry>;
  consolidated: ConsolidatedDashboard | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export const initialDashboardState: DashboardState = { byBusiness: {}, consolidated: null, status: 'idle', error: null };

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: initialDashboardState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchConsolidatedDashboard.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchConsolidatedDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.consolidated = action.payload;
      })
      .addCase(fetchConsolidatedDashboard.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      .addCase(fetchBusinessDashboard.pending, (state, action) => {
        const id = action.meta.arg.businessId;
        state.byBusiness[id] = { data: state.byBusiness[id]?.data ?? null, status: 'loading', error: null };
      })
      .addCase(fetchBusinessDashboard.fulfilled, (state, action) => {
        state.byBusiness[action.payload.businessId] = { data: action.payload, status: 'succeeded', error: null };
      })
      .addCase(fetchBusinessDashboard.rejected, (state, action) => {
        const id = action.meta.arg.businessId;
        state.byBusiness[id] = { data: state.byBusiness[id]?.data ?? null, status: 'failed', error: action.payload ?? { message: action.error.message ?? '' } };
      })
      .addCase(logout.fulfilled, () => initialDashboardState)
      .addCase(changePassword.fulfilled, () => initialDashboardState)
      .addCase(sessionExpired, () => initialDashboardState);
  },
});

export default dashboardSlice.reducer;
