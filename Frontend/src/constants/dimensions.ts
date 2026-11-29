import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const dimensions = {
  screenWidth: width,
  screenHeight: height,
  /** Phones narrower than this get slightly tighter paddings. */
  isCompact: width < 360,
  inputHeight: 52,
  buttonHeight: 52,
  tapTarget: 44,
  maxContentWidth: 560,
  logoSplash: 168,
  logoAuth: 96,
} as const;
