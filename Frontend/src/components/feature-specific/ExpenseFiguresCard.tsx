import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatCard } from '../cards/StatCard';
import { spacing } from '../../theme/spacing';
import type { ExpenseFigures } from '../../types/api';
import { formatCurrency } from '../../utils/formatters';

export function ExpenseFiguresCard({ expenses }: { expenses: ExpenseFigures }) {
  return (
    <View style={styles.grid} testID="expense-figures">
      <StatCard label="Total expenses" value={formatCurrency(expenses.totalExpenses)} hint={`${expenses.count} records`} testID="biz-expenses" />
      <StatCard label="Eligible input GST" value={formatCurrency(expenses.eligibleInputGst)} hint="Recoverable, not a cost" />
    </View>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md } });
