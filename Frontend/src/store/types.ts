/** Plain, serialisable error shape stored in Redux and returned by every rejected thunk. */
export interface SerializedError {
  message: string;
  status?: number | null;
  code?: string | null;
  fieldErrors?: Record<string, string[]> | null;
  isNetworkError?: boolean;
}
