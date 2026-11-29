/* eslint-env jest */
// Native modules are replaced with in-memory fakes so tests run in plain Node.
// Plain functions (not jest.fn) so jest.resetAllMocks() in individual tests cannot wipe their behaviour.
jest.mock('react-native-keychain', () => {
  let stored = null;
  return {
    setGenericPassword: async (username, password) => {
      stored = { username, password };
      return true;
    },
    getGenericPassword: async () => stored,
    resetGenericPassword: async () => {
      stored = null;
      return true;
    },
  };
});

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('react-native-bootsplash', () => ({
  __esModule: true,
  default: { hide: async () => undefined, isVisible: async () => false },
}));
