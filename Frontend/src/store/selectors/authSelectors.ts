import type { RootState } from '../reducers';

export const selectAuthStatus = (s: RootState) => s.auth.status;
export const selectUser = (s: RootState) => s.auth.user;
export const selectIsAdmin = (s: RootState) => s.auth.user?.role === 'Admin';
export const selectAuthError = (s: RootState) => s.auth.error;
export const selectSigningIn = (s: RootState) => s.auth.signingIn;
export const selectSessionExpired = (s: RootState) => s.auth.sessionExpired;
