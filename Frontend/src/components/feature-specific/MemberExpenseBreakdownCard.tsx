import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { spacing } from '../../theme/spacing';
import type { ExpenseByMember } from '../../types/api';
import { formatCurrency } from '../../utils/formatters';

/** Per-member expense totals. The server returns this only to the Admin and to members granted the dedicated permission. */
export function MemberExpenseBreakdownCard({ breakdown }: { breakdown: ExpenseByMember }) {
  return (
    <Card testID="member-breakdown">
      <AppText variant="caption" color="textMuted">
        {breakdown.basisLabel}
      </AppText>
      {breakdown.rows.map(row => (
        <View key={row.userId} style={styles.row}>
          <AppText style={styles.name} numberOfLines={1}>
            {row.name}
          </AppText>
          <AppText variant="bodyStrong">{formatCurrency(row.totalAmount)}</AppText>
        </View>
      ))}
      <View style={[styles.row, styles.total]}>
        <AppText variant="bodyStrong">Total</AppText>
        <AppText variant="bodyStrong" testID="breakdown-total">
          {formatCurrency(breakdown.grandTotal)}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, gap: spacing.md },
  name: { flex: 1 },
  total: { marginTop: spacing.xs },
});
