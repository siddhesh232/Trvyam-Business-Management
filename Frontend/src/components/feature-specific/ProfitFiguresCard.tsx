import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatCard } from '../cards/StatCard';
import { AppText } from '../common/AppText';
import { spacing } from '../../theme/spacing';
import type { ProfitFigures } from '../../types/api';
import { formatCurrency } from '../../utils/formatters';

export function ProfitFiguresCard({ profit }: { profit: ProfitFigures }) {
  return (
    <View style={styles.box} testID="profit-figures">
      <View style={styles.grid}>
        <StatCard label="Net profit" value={formatCurrency(profit.netProfit)} tone={profit.netProfit < 0 ? 'danger' : 'success'} testID="biz-net-profit" />
        <StatCard label="Cash flow" value={formatCurrency(profit.cashFlow)} tone={profit.cashFlow < 0 ? 'danger' : 'text'} hint="Received minus expenses" />
        <StatCard label="Net GST payable" value={formatCurrency(profit.netGstPayable)} hint="Output GST minus eligible input GST" />
        <StatCard label="Other adjustments" value={formatCurrency(profit.otherAdjustments)} />
      </View>
      <AppText variant="caption" color="textMuted">
        {profit.formula}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md } });
