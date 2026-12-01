import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { spacing } from '../../theme/spacing';
import type { ExpenseItem } from '../../types/api';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function RecentExpensesCard({ expenses }: { expenses: ExpenseItem[] }) {
  return (
    <Card testID="recent-expenses">
      {expenses.length === 0 ? <AppText color="textMuted">No expenses in this period.</AppText> : null}
      {expenses.map(expense => (
        <View key={expense.id} style={styles.row}>
          <View style={styles.left}>
            <AppText numberOfLines={1}>{expense.name}</AppText>
            <AppText variant="caption" color="textMuted">
              {formatDate(expense.expenseDate)} · {expense.purchasedByName}
            </AppText>
          </View>
          <AppText variant="bodyStrong">{formatCurrency(expense.totalAmount)}</AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, gap: spacing.md }, left: { flex: 1 } });
