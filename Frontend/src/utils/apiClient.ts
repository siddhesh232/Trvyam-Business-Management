import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { appConstants } from '../constants/appConstants';
import { authFreeEndpoints } from '../constants/apiEndpoints';
import { strings } from '../constants/strings';
import type { ProblemDetails } from '../types/api';

/** Normalised error every service call rejects with (serialisable fields only, safe to keep in Redux). */
export class ApiError extends Error {
  readonly status: number | null;
  readonly code: string | null;
  readonly fieldErrors: Record<string, string[]> | null;
  readonly traceId: string | null;
  readonly isNetworkError: boolean;

  constructor(init: {
    message: string;
    status?: number | null;
    code?: string | null;
    fieldErrors?: Record<string, string[]> | null;
    traceId?: string | null;
    isNetworkError?: boolean;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status ?? null;
    this.code = init.code ?? null;
    this.fieldErrors = init.fieldErrors ?? null;
    this.traceId = init.traceId ?? null;
    this.isNetworkError = init.isNetworkError ?? false;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (axios.isAxiosError(error)) {
    const response = (error as AxiosError<ProblemDetails>).response;
    if (!response) {
      return new ApiError({ message: strings.common.offline, isNetworkError: true });
    }
    const problem = response.data ?? {};
    const firstFieldMessage = problem.errors ? Object.values(problem.errors)[0]?.[0] : undefined;
    return new ApiError({
      message: firstFieldMessage ?? problem.title ?? strings.common.somethingWrong,
      status: response.status,
      code: problem.code ?? null,
      fieldErrors: problem.errors ?? null,
      traceId: problem.traceId ?? null,
    });
  }
  return new ApiError({ message: error instanceof Error ? error.message : strings.common.somethingWrong });
}

/** The store provides these so the HTTP layer has no dependency on Redux. */
export interface SessionBridge {
  getAccessToken: () => string | null;
  /** Obtains a fresh access token (rotating the refresh token). Rejects if the session cannot be renewed. */
  refreshAccessToken: () => Promise<string>;
  onSessionExpired: () => void;
}

let bridge: SessionBridge | null = null;
let inFlightRefresh: Promise<string> | null = null;

export function configureApiClient(next: SessionBridge): void {
  bridge = next;
  inFlightRefresh = null;
}

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const isAuthFree = (url?: string) => !!url && authFreeEndpoints.some(path => url.startsWith(path));

export const apiClient: AxiosInstance = axios.create({
  baseURL: appConstants.apiBaseUrl,
  timeout: appConstants.requestTimeoutMs,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(config => {
  const token = bridge?.getAccessToken();
  if (token && !isAuthFree(config.url)) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/**
 * One refresh at a time: the server rotates refresh tokens and treats re-use of an old one as theft (it revokes every
 * session), so parallel 401s must share a single refresh call.
 */
function refreshOnce(): Promise<string> {
  if (!bridge) {
    return Promise.reject(new ApiError({ message: strings.auth.sessionExpired, status: 401 }));
  }
  if (!inFlightRefresh) {
    inFlightRefresh = bridge.refreshAccessToken().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

apiClient.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined;
    if (error.response?.status === 401 && config && !config._retried && !isAuthFree(config.url) && bridge) {
      config._retried = true;
      let token: string;
      try {
        token = await refreshOnce();
      } catch (refreshError) {
        // Only a server-side rejection (401) of the refresh token ends the session. Being offline must not sign the user out.
        const info = refreshError as { status?: number | null; message?: string; isNetworkError?: boolean };
        if (info.status === 401) {
          bridge.onSessionExpired();
          throw new ApiError({ message: strings.auth.sessionExpired, status: 401 });
        }
        throw new ApiError({
          message: info.message ?? strings.common.somethingWrong,
          status: info.status ?? null,
          isNetworkError: info.isNetworkError ?? false,
        });
      }
      config.headers.set('Authorization', `Bearer ${token}`);
      return apiClient(config); // a failure of the retried call is reported as-is (it already passed through this interceptor)
    }
    throw toApiError(error);
  },
);
