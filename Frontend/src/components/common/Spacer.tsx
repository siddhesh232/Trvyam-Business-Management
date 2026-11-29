import React from 'react';
import { View } from 'react-native';
import { spacing } from '../../theme/spacing';

export function Spacer({ size = 'md', horizontal = false }: { size?: keyof typeof spacing; horizontal?: boolean }) {
  const value = spacing[size];
  return <View style={horizontal ? { width: value } : { height: value }} />;
}
