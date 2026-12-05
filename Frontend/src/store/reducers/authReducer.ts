import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { UserDto } from '../../types/api';
import type { SerializedError } from '../types';
import {
  bootstrapSession,
  changePassword,
  login,
  logout,
  refreshAccessToken,
  updateProfile,
} from '../actions/authActions';

export type AuthStatus = 'idle' | 'bootstrapping' | 'authenticated' | 'unauthenticated' | 'error';

export interface AuthState {
  status: AuthStatus;
  user: UserDto | null;
  /** Short-lived access token, memory only (never persisted). */
  accessToken: string | null;
  /** True while a login request is in flight. */
  signingIn: boolean;
  error: SerializedError | null;
  /** Set when the session ended because the refresh token was rejected; the login screen explains it. */
  sessionExpired: boolean;
}

export const initialAuthState: AuthState = {
  status: 'idle',
  user: null,
  accessToken: null,
  signingIn: false,
  error: null,
  sessionExpired: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    /** Called by the API client when the refresh token is no longer valid. */
    sessionExpired(state) {
      state.status = 'unauthenticated';
      state.user = null;
      state.accessToken = null;
      state.sessionExpired = true;
    },
    clearAuthError(state) {
      state.error = null;
    },
    dismissSessionExpired(state) {
      state.sessionExpired = false;
    },
    userUpdated(state, action: PayloadAction<UserDto>) {
      state.user = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(bootstrapSession.pending, state => {
        state.status = 'bootstrapping';
        state.error = null;
      })
      .addCase(bootstrapSession.fulfilled, (state, action) => {
        if (action.payload) {
          state.status = 'authenticated';
          state.user = action.payload.user;
          state.accessToken = action.payload.accessToken;
        } else {
          state.status = 'unauthenticated';
        }
      })
      .addCase(bootstrapSession.rejected, (state, action) => {
        state.status = 'error'; // e.g. offline at launch: the app offers a retry instead of logging the user out
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      .addCase(login.pending, state => {
        state.signingIn = true;
        state.error = null;
        state.sessionExpired = false;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.signingIn = false;
        state.status = 'authenticated';
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
      })
      .addCase(login.rejected, (state, action) => {
        state.signingIn = false;
        state.error = action.payload ?? { message: action.error.message ?? '' };
      })
      .addCase(refreshAccessToken.fulfilled, (state, action) => {
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(logout.fulfilled, () => ({ ...initialAuthState, status: 'unauthenticated' as AuthStatus }))
      // The signed-in user is replaced by what the server saved (it normalises the mobile number).
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(changePassword.fulfilled, () => ({ ...initialAuthState, status: 'unauthenticated' as AuthStatus }));
  },
});

export const { sessionExpired, clearAuthError, dismissSessionExpired, userUpdated } = authSlice.actions;
export default authSlice.reducer;
