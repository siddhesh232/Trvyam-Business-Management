import { authService } from '../../src/services/authService';
import { createAppStore } from '../../src/store/store';
import { bootstrapSession, changePassword, login, logout } from '../../src/store/actions/authActions';
import { sessionExpired } from '../../src/store/reducers/authReducer';
import { ApiError } from '../../src/utils/apiClient';
import { clearSession, loadRefreshToken, saveRefreshToken } from '../../src/utils/storage';
import { adminUser } from '../../test-utils/renderWithProviders';
import type { AuthResponse } from '../../src/types/api';

jest.mock('../../src/services/authService');
const service = authService as jest.Mocked<typeof authService>;

const session = (refresh = 'refresh-1'): AuthResponse => ({
  accessToken: 'access-1',
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
  refreshToken: refresh,
  refreshTokenExpiresAt: '2030-02-01T00:00:00Z',
  user: adminUser,
});

describe('auth thunks', () => {
  beforeEach(async () => {
    jest.resetAllMocks();
    await clearSession();
  });

  it('login keeps the access token in memory and ONLY the refresh token in secure storage', async () => {
    service.login.mockResolvedValue(session());
    const store = createAppStore();
    await store.dispatch(login({ username: ' admin ', password: 'secret-pass-1' }));

    expect(service.login).toHaveBeenCalledWith({ username: 'admin', password: 'secret-pass-1' });
    expect(store.getState().auth).toMatchObject({ status: 'authenticated', accessToken: 'access-1', user: { username: 'admin' } });
    expect(await loadRefreshToken()).toBe('refresh-1');
    expect(JSON.stringify(store.getState())).not.toContain('refresh-1');
  });

  it('a failed login stores the message and does not authenticate', async () => {
    service.login.mockRejectedValue(new ApiError({ message: 'Invalid username or password.', status: 401 }));
    const store = createAppStore();
    await store.dispatch(login({ username: 'admin', password: 'wrong' }));
    expect(store.getState().auth.status).not.toBe('authenticated');
    expect(store.getState().auth.error).toMatchObject({ status: 401, message: 'Invalid username or password.' });
    expect(await loadRefreshToken()).toBeNull();
  });

  describe('bootstrapSession', () => {
    it('goes straight to signed-out when nothing is stored (no network call)', async () => {
      const store = createAppStore();
      await store.dispatch(bootstrapSession());
      expect(store.getState().auth.status).toBe('unauthenticated');
      expect(service.refresh).not.toHaveBeenCalled();
    });

    it('restores the session and persists the ROTATED refresh token', async () => {
      await saveRefreshToken('refresh-1');
      service.refresh.mockResolvedValue(session('refresh-2'));
      const store = createAppStore();
      await store.dispatch(bootstrapSession());
      expect(service.refresh).toHaveBeenCalledWith('refresh-1');
      expect(store.getState().auth.status).toBe('authenticated');
      expect(await loadRefreshToken()).toBe('refresh-2');
    });

    it('signs out and wipes storage when the server rejects the stored token', async () => {
      await saveRefreshToken('stale');
      service.refresh.mockRejectedValue(new ApiError({ message: 'Invalid refresh token.', status: 401 }));
      const store = createAppStore();
      await store.dispatch(bootstrapSession());
      expect(store.getState().auth.status).toBe('unauthenticated');
      expect(await loadRefreshToken()).toBeNull();
    });

    it('keeps the stored token and offers a retry when the server cannot be reached', async () => {
      await saveRefreshToken('keep-me');
      service.refresh.mockRejectedValue(new ApiError({ message: 'offline', isNetworkError: true }));
      const store = createAppStore();
      await store.dispatch(bootstrapSession());
      expect(store.getState().auth.status).toBe('error');
      expect(await loadRefreshToken()).toBe('keep-me');
    });
  });

  it('logout calls the server, clears storage and wipes user data', async () => {
    service.login.mockResolvedValue(session());
    service.logout.mockResolvedValue();
    const store = createAppStore();
    await store.dispatch(login({ username: 'admin', password: 'x' }));
    await store.dispatch(logout());
    expect(service.logout).toHaveBeenCalledWith('refresh-1');
    expect(await loadRefreshToken()).toBeNull();
    expect(store.getState().auth).toMatchObject({ status: 'unauthenticated', user: null, accessToken: null });
  });

  it('logout still signs out locally if the server call fails', async () => {
    await saveRefreshToken('r');
    service.logout.mockRejectedValue(new ApiError({ message: 'offline', isNetworkError: true }));
    const store = createAppStore();
    await store.dispatch(logout());
    expect(await loadRefreshToken()).toBeNull();
    expect(store.getState().auth.status).toBe('unauthenticated');
  });

  it('changing the password signs the user out (the server revokes every session)', async () => {
    service.login.mockResolvedValue(session());
    service.changePassword.mockResolvedValue();
    const store = createAppStore();
    await store.dispatch(login({ username: 'admin', password: 'x' }));
    await store.dispatch(changePassword({ currentPassword: 'x', newPassword: 'Brand-New-Pass-77', confirmPassword: 'Brand-New-Pass-77' }));
    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(await loadRefreshToken()).toBeNull();
  });

  it('sessionExpired (from the HTTP layer) clears the user and flags the login screen', () => {
    const store = createAppStore({ auth: { status: 'authenticated', user: adminUser, accessToken: 'a', signingIn: false, error: null, sessionExpired: false } } as never);
    store.dispatch(sessionExpired());
    expect(store.getState().auth).toMatchObject({ status: 'unauthenticated', user: null, accessToken: null, sessionExpired: true });
  });
});

describe('updateProfile', () => {
  const { updateProfile } = jest.requireActual('../../src/store/actions/authActions') as typeof import('../../src/store/actions/authActions');
  const body = { name: 'New Name', mobile: '9000000000', email: 'a@b.test', avatarUrl: null };

  beforeEach(() => jest.resetAllMocks());

  it('replaces the signed-in user with what the server saved', async () => {
    service.login.mockResolvedValue(session());
    const store = createAppStore();
    await store.dispatch(login({ username: 'admin', password: 'secret-pass-1' }));
    service.updateProfile.mockResolvedValue({ ...adminUser, name: 'New Name', mobile: '9000000000' });
    await store.dispatch(updateProfile(body));
    expect(service.updateProfile).toHaveBeenCalledWith(body);
    expect(store.getState().auth.user?.name).toBe('New Name');
    expect(store.getState().auth.status).toBe('authenticated');
  });

  it('keeps the user and the server message when the save is refused', async () => {
    service.login.mockResolvedValue(session());
    const store = createAppStore();
    await store.dispatch(login({ username: 'admin', password: 'secret-pass-1' }));
    service.updateProfile.mockRejectedValue(new ApiError({ message: 'Validation failed', status: 400, fieldErrors: { email: ['Enter a valid email.'] } }));
    const result = await store.dispatch(updateProfile(body));
    expect(updateProfile.rejected.match(result)).toBe(true);
    expect((result as { payload?: { fieldErrors?: Record<string, string[]> } }).payload?.fieldErrors?.email?.[0]).toBe('Enter a valid email.');
    expect(store.getState().auth.user?.name).toBe('Site Admin');
  });
});
