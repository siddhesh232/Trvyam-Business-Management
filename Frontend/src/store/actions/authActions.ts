import { createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';
import type { AuthResponse, ChangePasswordRequest, LoginRequest, ResetPasswordRequest, UpdateProfileRequest, UserDto } from '../../types/api';
import { toApiError } from '../../utils/apiClient';
import { clearSession, loadRefreshToken, saveRefreshToken } from '../../utils/storage';
import type { SerializedError } from '../types';

/** Thunks cannot import RootState from store.ts (cycle), so the few state reads they need use this structural type. */
type Config = { rejectValue: SerializedError };

export interface SessionPayload {
  user: UserDto;
  accessToken: string;
}

const toSerialized = (error: unknown): SerializedError => {
  const e = toApiError(error);
  return { message: e.message, status: e.status, code: e.code, fieldErrors: e.fieldErrors, isNetworkError: e.isNetworkError };
};

const toSession = (r: AuthResponse): SessionPayload => ({ user: r.user, accessToken: r.accessToken });

/** On launch: trade the stored refresh token for a fresh session. Offline => rejected (retry), invalid => signed out. */
export const bootstrapSession = createAsyncThunk<SessionPayload | null, void, Config>(
  'auth/bootstrap',
  async (_, { rejectWithValue }) => {
    const stored = await loadRefreshToken();
    if (!stored) {
      return null;
    }
    try {
      const response = await authService.refresh(stored);
      await saveRefreshToken(response.refreshToken); // rotated: always persist the new one
      return toSession(response);
    } catch (error) {
      const e = toApiError(error);
      if (e.status === 401) {
        await clearSession();
        return null;
      }
      return rejectWithValue(toSerialized(e));
    }
  },
);

export const login = createAsyncThunk<SessionPayload, LoginRequest, Config>('auth/login', async (body, { rejectWithValue }) => {
  try {
    const response = await authService.login({ username: body.username.trim(), password: body.password });
    await saveRefreshToken(response.refreshToken);
    return toSession(response);
  } catch (error) {
    return rejectWithValue(toSerialized(error));
  }
});

/** Used by the HTTP layer after a 401. The new refresh token is stored before the retry proceeds. */
export const refreshAccessToken = createAsyncThunk<SessionPayload, void, Config>(
  'auth/refreshAccessToken',
  async (_, { rejectWithValue }) => {
    const stored = await loadRefreshToken();
    if (!stored) {
      return rejectWithValue({ message: 'No session', status: 401 });
    }
    try {
      const response = await authService.refresh(stored);
      await saveRefreshToken(response.refreshToken);
      return toSession(response);
    } catch (error) {
      if (toApiError(error).status === 401) {
        await clearSession();
      }
      return rejectWithValue(toSerialized(error));
    }
  },
);

/** Best-effort server logout, then always clear the local session. */
export const logout = createAsyncThunk<void, void, Config>('auth/logout', async () => {
  const stored = await loadRefreshToken();
  if (stored) {
    try {
      await authService.logout(stored);
    } catch {
      /* the local session is cleared regardless */
    }
  }
  await clearSession();
});

export const forgotPassword = createAsyncThunk<void, string, Config>('auth/forgotPassword', async (identifier, { rejectWithValue }) => {
  try {
    await authService.forgotPassword(identifier.trim());
  } catch (error) {
    return rejectWithValue(toSerialized(error));
  }
});

export const resetPassword = createAsyncThunk<void, ResetPasswordRequest, Config>('auth/resetPassword', async (body, { rejectWithValue }) => {
  try {
    await authService.resetPassword({ ...body, identifier: body.identifier.trim(), temporaryPassword: body.temporaryPassword.trim() });
  } catch (error) {
    return rejectWithValue(toSerialized(error));
  }
});

/** The server revokes every session after a password change, so success also clears the local session. */
export const changePassword = createAsyncThunk<void, ChangePasswordRequest, Config>('auth/changePassword', async (body, { rejectWithValue }) => {
  try {
    await authService.changePassword(body);
    await clearSession();
  } catch (error) {
    return rejectWithValue(toSerialized(error));
  }
});

export const updateProfile = createAsyncThunk<UserDto, UpdateProfileRequest, Config>('auth/updateProfile', async (body, { rejectWithValue }) => {
  try {
    return await authService.updateProfile(body);
  } catch (error) {
    return rejectWithValue(toSerialized(error));
  }
});
