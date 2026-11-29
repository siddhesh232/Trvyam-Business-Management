import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import { AppText } from '../common/AppText';

export function Loader({ label = strings.common.loading, inline = false }: { label?: string; inline?: boolean }) {
  return (
    <View style={inline ? styles.inline : styles.fill} accessibilityRole="progressbar" accessibilityLabel={label} testID="loader">
      <ActivityIndicator size={inline ? 'small' : 'large'} color={colors.primary} />
      {!inline ? (
        <AppText color="textMuted" style={styles.label}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  inline: { padding: spacing.lg, alignItems: 'center' },
  label: { marginTop: spacing.md },
});
