import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatCard } from '../cards/StatCard';
import { spacing } from '../../theme/spacing';
import type { SalesFigures } from '../../types/api';
import { formatCurrency, formatQuantity } from '../../utils/formatters';

export function SalesFiguresCard({ sales }: { sales: SalesFigures }) {
  return (
    <View style={styles.grid} testID="sales-figures">
      <StatCard label="Net sales" value={formatCurrency(sales.netSales)} hint="Excl. GST, after discounts and returns" testID="biz-net-sales" />
      <StatCard label="Gross sales" value={formatCurrency(sales.grossSales)} testID="biz-gross-sales" />
      <StatCard label="Returns" value={formatCurrency(sales.salesReturns)} />
      <StatCard label="Output GST" value={formatCurrency(sales.outputGst)} hint="Collected on sales, net of returns" />
      <StatCard label="Orders" value={String(sales.salesCount)} hint={`${formatQuantity(sales.quantitySold)} units sold`} />
    </View>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md } });
