import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { LoginScreen } from '../../src/screens/Authentication/LoginScreen';
import { authService } from '../../src/services/authService';
import { ApiError } from '../../src/utils/apiClient';
import { adminUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

jest.mock('../../src/services/authService');
const service = authService as jest.Mocked<typeof authService>;

const navigation = { navigate: jest.fn() };
const renderLogin = (state = stateFor(null)) =>
  renderWithStore(<LoginScreen navigation={navigation as never} route={{ key: 'Login', name: 'Login' } as never} />, state);

describe('LoginScreen', () => {
  beforeEach(() => resetMocks(service));

  it('validates required fields and does not call the API', async () => {
    const { getByTestId, findByTestId } = renderLogin();
    fireEvent.press(getByTestId('login-submit'));
    expect((await findByTestId('error-username')).props.children).toBe('This field is required');
    expect((await findByTestId('error-password')).props.children).toBe('This field is required');
    expect(service.login).not.toHaveBeenCalled();
  });

  it('submits trimmed credentials and signs in', async () => {
    service.login.mockResolvedValue({ accessToken: 'a', accessTokenExpiresAt: '', refreshToken: 'r', refreshTokenExpiresAt: '', user: adminUser });
    const { getByTestId, store } = renderLogin();
    fireEvent.changeText(getByTestId('input-username'), ' admin ');
    fireEvent.changeText(getByTestId('input-password'), 'Admin-Pass-12345');
    fireEvent.press(getByTestId('login-submit'));
    await waitFor(() => expect(store.getState().auth.status).toBe('authenticated'));
    expect(service.login).toHaveBeenCalledWith({ username: 'admin', password: 'Admin-Pass-12345' });
  });

  it('shows a friendly message when the credentials are wrong', async () => {
    service.login.mockRejectedValue(new ApiError({ message: 'x', status: 401 }));
    const { getByTestId, findByText } = renderLogin();
    fireEvent.changeText(getByTestId('input-username'), 'admin');
    fireEvent.changeText(getByTestId('input-password'), 'nope');
    fireEvent.press(getByTestId('login-submit'));
    expect(await findByText('Invalid username or password.')).toBeTruthy();
  });

  it('shows the connection message when the server is unreachable', async () => {
    service.login.mockRejectedValue(new ApiError({ message: 'Cannot reach the server. Check your connection and try again.', isNetworkError: true }));
    const { getByTestId, findByText } = renderLogin();
    fireEvent.changeText(getByTestId('input-username'), 'admin');
    fireEvent.changeText(getByTestId('input-password'), 'whatever');
    fireEvent.press(getByTestId('login-submit'));
    expect(await findByText(/Cannot reach the server/)).toBeTruthy();
  });

  it('explains an expired session and tells users to contact the administrator (no self-service reset)', () => {
    const state = stateFor(null);
    state.auth.sessionExpired = true;
    const { getByTestId, queryByTestId } = renderLogin(state);
    expect(getByTestId('session-expired')).toBeTruthy();
    expect(getByTestId('forgot-note')).toHaveTextContent('Forgot password? Contact your administrator.');
    expect(queryByTestId('forgot-link')).toBeNull();
  });
});
