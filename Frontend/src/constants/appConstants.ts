import { API_BASE_URL, APP_ENV } from '@env';

/** Development fallback only (Android emulator -> host machine). Release builds must provide API_BASE_URL. */
const DEV_FALLBACK_API = 'http://10.0.2.2:5000/api/v1';

export const appConstants = {
  appName: 'Trvyam Management',
  environment: APP_ENV ?? 'development',
  apiBaseUrl: (API_BASE_URL ?? DEV_FALLBACK_API).replace(/\/+$/, ''),
  requestTimeoutMs: 20000,
  /** The animated splash stays at least this long so the branding is readable. */
  splashMinMs: 1400,
  keychainService: 'com.trvyam.management.session',
  defaultPageSize: 20,
  passwordMinLength: 10,
} as const;
