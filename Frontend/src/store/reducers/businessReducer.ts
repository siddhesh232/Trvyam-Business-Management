import { createSlice } from '@reduxjs/toolkit';
import type { BusinessDetail, BusinessListItem, MyPermissions } from '../../types/api';
import { fetchBusinessDetail, fetchBusinesses, fetchPermissions } from '../actions/businessActions';
import { logout, changePassword } from '../actions/authActions';
import { sessionExpired } from './authReducer';
import type { SerializedError } from '../types';

export interface BusinessState {
  items: BusinessListItem[];
  total: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
  permissionsByBusiness: Record<number, MyPermissions>;
  details: Record<number, BusinessDetail>;
}

export const initialBusinessState: BusinessState = {
  items: [],
  total: 0,
  status: 'idle',
  error: null,
  permissionsByBusiness: {},
  details: {},
};

const businessSlice = createSlice({
  name: 'business',
  initialState: initialBusinessState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchBusinesses.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchBusinesses.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.total = action.payload.total;
      })
      .addCase(fetchBusinesses.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      .addCase(fetchBusinessDetail.fulfilled, (state, action) => {
        state.details[action.payload.id] = action.payload;
      })
      .addCase(fetchPermissions.fulfilled, (state, action) => {
        state.permissionsByBusiness[action.payload.businessId] = action.payload;
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialBusinessState)
      .addCase(changePassword.fulfilled, () => initialBusinessState)
      .addCase(sessionExpired, () => initialBusinessState);
  },
});

export default businessSlice.reducer;
