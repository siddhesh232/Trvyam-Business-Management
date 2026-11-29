import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

const sources = {
  full: require('../../assets/branding/logo-full.png'),
  emblem: require('../../assets/branding/logo-emblem.png'),
};
/** Native aspect ratios of the supplied artwork (width / height); the logo is never stretched. */
const ratios = { full: 953 / 1010, emblem: 673 / 666 };

interface BrandLogoProps {
  variant?: 'full' | 'emblem';
  width: number;
  style?: StyleProp<ImageStyle>;
}

export function BrandLogo({ variant = 'full', width, style }: BrandLogoProps) {
  return (
    <Image
      source={sources[variant]}
      resizeMode="contain"
      accessibilityLabel="Trvyam logo"
      style={[{ width, height: width / ratios[variant] }, style]}
    />
  );
}
