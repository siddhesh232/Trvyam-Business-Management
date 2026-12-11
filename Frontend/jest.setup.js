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

jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: { fs: { dirs: { CacheDir: '/cache' }, writeFile: async () => 0 } },
}));

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: async () => ({ success: true }), shareSingle: async () => ({ success: true }) },
  Social: { Whatsapp: 'whatsapp', Whatsappbusiness: 'whatsappbusiness' },
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(async () => ({ didCancel: true })),
}));
