import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { getInitials } from '../../utils/formatters';
import { AppText } from './AppText';

export function Avatar({ name, size = 56 }: { name: string; size?: number }) {
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]} accessibilityLabel={`Avatar of ${name}`}>
      <AppText variant="heading" color="onPrimary" style={{ fontSize: size * 0.36 }}>
        {getInitials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ circle: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' } });
