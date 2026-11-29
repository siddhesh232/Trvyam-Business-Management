import React from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { ColorToken, colors } from '../../constants/colors';
import { TypographyVariant, typography } from '../../theme/typography';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

/** The only text primitive screens should use, so typography and colour always come from the theme. */
export function AppText({ variant = 'body', color = 'text', align, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[typography[variant], { color: colors[color], textAlign: align }, style]} />;
}
