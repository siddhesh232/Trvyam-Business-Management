import { apiEndpoints } from '../constants/apiEndpoints';
import type { AuthResponse, ChangePasswordRequest, LoginRequest, ResetPasswordRequest, UpdateProfileRequest, UserDto } from '../types/api';
import { apiClient } from '../utils/apiClient';

export const authService = {
  async login(body: LoginRequest): Promise<AuthResponse> {
    return (await apiClient.post<AuthResponse>(apiEndpoints.auth.login, body)).data;
  },
  async refresh(refreshToken: string): Promise<AuthResponse> {
    return (await apiClient.post<AuthResponse>(apiEndpoints.auth.refresh, { refreshToken })).data;
  },
  async logout(refreshToken: string): Promise<void> {
    await apiClient.post(apiEndpoints.auth.logout, { refreshToken });
  },
  async forgotPassword(identifier: string): Promise<void> {
    await apiClient.post(apiEndpoints.auth.forgotPassword, { identifier });
  },
  async resetPassword(body: ResetPasswordRequest): Promise<void> {
    await apiClient.post(apiEndpoints.auth.resetPassword, body);
  },
  /** Admin only on the server. Returns the saved profile. */
  async updateProfile(body: UpdateProfileRequest): Promise<UserDto> {
    return (await apiClient.put<UserDto>(apiEndpoints.me, body)).data;
  },
  async changePassword(body: ChangePasswordRequest): Promise<void> {
    await apiClient.post(apiEndpoints.auth.changePassword, body);
  },
};
