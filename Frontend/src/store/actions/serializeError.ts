import { toApiError } from '../../utils/apiClient';
import type { SerializedError } from '../types';

/** Converts any thrown value into the plain, serialisable error stored in Redux (keeps server field errors for forms). */
export function serializeError(error: unknown): SerializedError {
  const e = toApiError(error);
  return { message: e.message, status: e.status, code: e.code, fieldErrors: e.fieldErrors, isNetworkError: e.isNetworkError };
}
