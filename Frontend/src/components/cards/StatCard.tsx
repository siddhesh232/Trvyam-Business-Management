import React from 'react';
import { StyleSheet } from 'react-native';
import { ColorToken } from '../../constants/colors';
import { spacing } from '../../theme/spacing';
import { AppText } from '../common/AppText';
import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: string;
  tone?: ColorToken;
  hint?: string;
  testID?: string;
}

export function StatCard({ label, value, tone = 'text', hint, testID }: StatCardProps) {
  return (
    <Card style={styles.card} testID={testID}>
      <AppText variant="label" color="textMuted">
        {label}
      </AppText>
      <AppText variant="title" color={tone} numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" color="textMuted">
          {hint}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { flexGrow: 1, flexBasis: '46%', gap: spacing.xs }, value: { marginTop: spacing.xxs } });
