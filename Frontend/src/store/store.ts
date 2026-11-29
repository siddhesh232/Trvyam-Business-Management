import { configureStore } from '@reduxjs/toolkit';
import { configureApiClient } from '../utils/apiClient';
import { refreshAccessToken } from './actions/authActions';
import { rootReducer, RootState } from './reducers';
import { sessionExpired } from './reducers/authReducer';

/** Factory so tests can build isolated stores. The default app store is created below. */
export function createAppStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({ reducer: rootReducer, preloadedState: preloadedState as RootState | undefined });

  // Connect the HTTP layer to the session without the HTTP layer knowing about Redux.
  configureApiClient({
    getAccessToken: () => store.getState().auth.accessToken,
    refreshAccessToken: async () => (await store.dispatch(refreshAccessToken()).unwrap()).accessToken,
    onSessionExpired: () => store.dispatch(sessionExpired()),
  });
  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];

export const store = createAppStore();
export type { RootState };
