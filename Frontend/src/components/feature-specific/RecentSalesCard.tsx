import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { spacing } from '../../theme/spacing';
import type { RecentSale } from '../../types/api';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function RecentSalesCard({ sales }: { sales: RecentSale[] }) {
  return (
    <Card testID="recent-sales">
      {sales.length === 0 ? <AppText color="textMuted">No sales in this period.</AppText> : null}
      {sales.map(sale => (
        <View key={sale.id} style={styles.row}>
          <View style={styles.left}>
            <AppText numberOfLines={1}>{sale.customerName}</AppText>
            <AppText variant="caption" color="textMuted">
              {formatDate(sale.orderDate)}
            </AppText>
          </View>
          <AppText variant="bodyStrong">{formatCurrency(sale.finalAmount)}</AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, gap: spacing.md }, left: { flex: 1 } });
