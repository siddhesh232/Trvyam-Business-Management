import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

export function EmptyState({ title = strings.common.noResults, message, icon = 'inbox' }: { title?: string; message?: string; icon?: IconName }) {
  return (
    <View style={styles.box} accessibilityRole="summary">
      <Icon name={icon} size={40} color={colors.textMuted} />
      <AppText variant="heading" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText color="textMuted" align="center">
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', gap: spacing.sm, padding: spacing.xxl } });
