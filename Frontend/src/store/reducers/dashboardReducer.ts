import { createSlice } from '@reduxjs/toolkit';
import type { ConsolidatedDashboard } from '../../types/api';
import { fetchConsolidatedDashboard } from '../actions/dashboardActions';
import { changePassword, logout } from '../actions/authActions';
import { sessionExpired } from './authReducer';
import type { SerializedError } from '../types';

export interface DashboardState {
  consolidated: ConsolidatedDashboard | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export const initialDashboardState: DashboardState = { consolidated: null, status: 'idle', error: null };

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
      .addCase(logout.fulfilled, () => initialDashboardState)
      .addCase(changePassword.fulfilled, () => initialDashboardState)
      .addCase(sessionExpired, () => initialDashboardState);
  },
});

export default dashboardSlice.reducer;
