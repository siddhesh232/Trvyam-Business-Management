import { ViewStyle } from 'react-native';
import { colors } from '../constants/colors';

const base = { shadowColor: colors.primaryDark } as const;

export const shadows = {
  none: {} as ViewStyle,
  sm: { ...base, shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 } as ViewStyle,
  md: { ...base, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 } as ViewStyle,
  lg: { ...base, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 } as ViewStyle,
};
