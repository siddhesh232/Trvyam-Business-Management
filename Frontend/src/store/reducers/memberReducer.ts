import { createSlice } from '@reduxjs/toolkit';
import type { Member } from '../../types/api';
import { changePassword, logout } from '../actions/authActions';
import { createMember, deleteMember, fetchMembers, updateMember } from '../actions/memberActions';
import type { SerializedError } from '../types';
import { sessionExpired } from './authReducer';

export interface MemberState {
  items: Member[];
  total: number;
  page: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: SerializedError | null;
}

export const initialMemberState: MemberState = { items: [], total: 0, page: 0, status: 'idle', error: null };

const memberSlice = createSlice({
  name: 'member',
  initialState: initialMemberState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchMembers.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMembers.fulfilled, (state, action) => {
        const { items, page, total } = action.payload;
        state.items = page > 1 ? [...state.items, ...items.filter(n => !state.items.some(o => o.id === n.id))] : items;
        state.page = page;
        state.total = total;
        state.status = 'succeeded';
      })
      .addCase(fetchMembers.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      .addCase(createMember.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.total += 1;
      })
      .addCase(updateMember.fulfilled, (state, action) => {
        const index = state.items.findIndex(m => m.id === action.payload.id);
        if (index >= 0) {
          state.items[index] = action.payload;
        }
      })
      .addCase(deleteMember.fulfilled, (state, action) => {
        state.items = state.items.filter(m => m.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
      })
      // Never keep one user's data around for the next sign-in.
      .addCase(logout.fulfilled, () => initialMemberState)
      .addCase(changePassword.fulfilled, () => initialMemberState)
      .addCase(sessionExpired, () => initialMemberState);
  },
});

export default memberSlice.reducer;
