/* eslint-env jest */
const { configure } = require('@testing-library/react-native');

// Screens render whole navigators; give async queries headroom when workers run in parallel on slow CI machines.
configure({ asyncUtilTimeout: 5000 });
jest.setTimeout(20000);
