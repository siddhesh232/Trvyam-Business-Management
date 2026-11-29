import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { AppText } from './AppText';
import { Icon } from './Icon';

export function ErrorState({ message = strings.common.somethingWrong, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <View style={styles.box} testID="error-state">
      <Icon name="alert" size={40} color={colors.danger} />
      <AppText variant="heading" align="center">
        {strings.common.somethingWrong}
      </AppText>
      <AppText color="textMuted" align="center">
        {message}
      </AppText>
      {onRetry ? <PrimaryButton title={strings.common.retry} onPress={onRetry} variant="secondary" fullWidth={false} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', gap: spacing.sm, padding: spacing.xxl } });
