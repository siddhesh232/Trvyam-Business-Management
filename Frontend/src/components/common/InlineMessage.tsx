import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { radius, spacing } from '../../theme/spacing';
import { AppText } from './AppText';
import { Icon } from './Icon';

type Tone = 'error' | 'success' | 'info' | 'warning';

const tones = {
  error: { bg: colors.dangerTint, fg: colors.danger, icon: 'alert' },
  success: { bg: colors.successTint, fg: colors.success, icon: 'check' },
  info: { bg: colors.infoTint, fg: colors.info, icon: 'alert' },
  warning: { bg: colors.warningTint, fg: colors.warning, icon: 'alert' },
} as const;

export function InlineMessage({ tone = 'info', message, testID }: { tone?: Tone; message: string; testID?: string }) {
  const t = tones[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg }]} accessibilityRole={tone === 'error' ? 'alert' : undefined} testID={testID}>
      <Icon name={t.icon} size={18} color={t.fg} />
      <AppText variant="caption" style={[styles.text, { color: t.fg }]}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  text: { flex: 1 },
});
