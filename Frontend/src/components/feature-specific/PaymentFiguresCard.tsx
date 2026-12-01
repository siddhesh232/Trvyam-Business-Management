import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatCard } from '../cards/StatCard';
import { spacing } from '../../theme/spacing';
import type { PaymentFigures } from '../../types/api';
import { formatCurrency } from '../../utils/formatters';

export function PaymentFiguresCard({ payments }: { payments: PaymentFigures }) {
  return (
    <View style={styles.grid} testID="payment-figures">
      <StatCard label="Received" value={formatCurrency(payments.amountReceived)} tone="success" testID="biz-received" />
      <StatCard label="Outstanding" value={formatCurrency(payments.outstandingAmount)} tone="warning" testID="biz-outstanding" />
      {payments.refundsDue > 0 ? <StatCard label="Refunds due" value={formatCurrency(payments.refundsDue)} tone="danger" hint="Paid more than now due after returns" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md } });
