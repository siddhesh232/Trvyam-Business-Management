import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../theme/spacing';
import { AppText } from './AppText';

export function SectionHeader({ title, caption }: { title: string; caption?: string }) {
  return (
    <View style={styles.box}>
      <AppText variant="heading">{title}</AppText>
      {caption ? (
        <AppText variant="caption" color="textMuted">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { marginTop: spacing.xl, marginBottom: spacing.md, gap: spacing.xxs } });
