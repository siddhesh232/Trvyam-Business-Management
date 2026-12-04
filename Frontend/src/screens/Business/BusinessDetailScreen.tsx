import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { BusinessAdminCard } from '../../components/feature-specific/BusinessAdminCard';
import { BusinessModulesCard } from '../../components/feature-specific/BusinessModulesCard';
import { ExpenseFiguresCard } from '../../components/feature-specific/ExpenseFiguresCard';
import { MemberExpenseBreakdownCard } from '../../components/feature-specific/MemberExpenseBreakdownCard';
import { PaymentFiguresCard } from '../../components/feature-specific/PaymentFiguresCard';
import { ProfitFiguresCard } from '../../components/feature-specific/ProfitFiguresCard';
import { RecentExpensesCard } from '../../components/feature-specific/RecentExpensesCard';
import { RecentSalesCard } from '../../components/feature-specific/RecentSalesCard';
import { SalesFiguresCard } from '../../components/feature-specific/SalesFiguresCard';
import { Chip } from '../../components/inputs/Chip';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchBusinessDetail, fetchPermissions } from '../../store/actions/businessActions';
import { fetchBusinessDashboard } from '../../store/actions/dashboardActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectBusinessDetail } from '../../store/selectors/businessSelectors';
import { selectBusinessDashboard } from '../../store/selectors/dashboardSelectors';
import { spacing } from '../../theme/spacing';
import { RangePreset, rangeForPreset } from '../../utils/dateUtils';

type Props = NativeStackScreenProps<BusinessStackParamList, 'BusinessDetail'>;

const presets: { key: RangePreset; label: string }[] = [
  { key: 'all', label: strings.business.rangeAll },
  { key: 'month', label: strings.business.rangeMonth },
  { key: 'last30', label: strings.business.rangeLast30 },
];

/**
 * Business overview + permission-aware figures. The API omits any section the caller may not see, so this screen simply
 * renders what is present (it never guesses or zero-fills hidden data).
 */
export function BusinessDetailScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const detail = useAppSelector(selectBusinessDetail(businessId));
  const entry = useAppSelector(selectBusinessDashboard(businessId));
  const [preset, setPreset] = useState<RangePreset>('all');
  const range = useMemo(() => rangeForPreset(preset), [preset]);

  const load = useCallback(() => {
    dispatch(fetchBusinessDetail(businessId));
    dispatch(fetchPermissions(businessId));
    dispatch(fetchBusinessDashboard({ businessId, range }));
  }, [dispatch, businessId, range]);

  // Also when coming back from Sales or Expenses, so the figures are never stale.
  useFocusEffect(load);

  const dashboard = entry?.data;
  const loading = entry?.status === 'loading';

  if (!detail && !dashboard) {
    if (entry?.status === 'failed') {
      return <ErrorState message={entry.error?.message} onRetry={load} />;
    }
    return <Loader />;
  }

  const hasFigures = !!(dashboard && (dashboard.sales || dashboard.payments || dashboard.expenses || dashboard.profit));

  return (
    <ScreenContainer
      scroll
      edges={['left', 'right']}
      refreshControl={<RefreshControl refreshing={!!loading} onRefresh={load} tintColor={colors.primary} />}>
      {detail ? (
        <Card testID="business-overview">
          <View style={styles.titleRow}>
            <AppText variant="title" style={styles.flex}>
              {detail.name}
            </AppText>
            {!detail.isActive ? <Badge label="Inactive" tone="warning" /> : null}
          </View>
          {detail.category ? <AppText color="textMuted">{detail.category}</AppText> : null}
          {detail.description ? <AppText style={styles.gap}>{detail.description}</AppText> : null}
          {detail.gstNumber ? <AppText variant="caption" color="textMuted" style={styles.gap}>GSTIN {detail.gstNumber}</AppText> : null}
          {detail.addressLine ? <AppText variant="caption" color="textMuted">{detail.addressLine}</AppText> : null}
        </Card>
      ) : null}

      <SectionHeader title={strings.modules.title} />
      <BusinessModulesCard businessId={businessId} onOpenExpenses={() => navigation.navigate('ExpenseList', { businessId, name: detail?.name })} onOpenCatalog={() => navigation.navigate('BusinessCatalog', { businessId, name: detail?.name })} onOpenCustomers={() => navigation.navigate('CustomerList', { businessId, name: detail?.name })} onOpenSales={() => navigation.navigate('SaleList', { businessId, name: detail?.name })} onOpenInvoices={() => navigation.navigate('InvoiceList', { businessId, name: detail?.name })} />

      <RequireAdmin>
        <SectionHeader title={strings.businessAdmin.administration} />
      </RequireAdmin>
      <BusinessAdminCard onEdit={() => navigation.navigate('BusinessForm', { businessId })} onTeam={() => navigation.navigate('BusinessTeam', { businessId })} onAdjustments={() => navigation.navigate('AdjustmentList', { businessId, name: detail?.name })} />

      <SectionHeader title={strings.business.figures} />
      <View style={styles.chips}>
        {presets.map(p => (
          <Chip key={p.key} label={p.label} selected={preset === p.key} onPress={() => setPreset(p.key)} testID={`range-${p.key}`} />
        ))}
      </View>
      {entry?.status === 'failed' && !dashboard ? <ErrorState message={entry.error?.message} onRetry={load} /> : null}
      {dashboard && !hasFigures ? <InlineMessage tone="info" message={strings.business.noFigures} testID="no-figures" /> : null}
      {dashboard?.sales ? <><SectionHeader title="Sales" /><SalesFiguresCard sales={dashboard.sales} /></> : null}
      {dashboard?.payments ? <><SectionHeader title="Payments" /><PaymentFiguresCard payments={dashboard.payments} /></> : null}
      {dashboard?.expenses ? <><SectionHeader title="Expenses" /><ExpenseFiguresCard expenses={dashboard.expenses} /></> : null}
      {dashboard?.expenseByMember ? <><SectionHeader title="Expenses by member" /><MemberExpenseBreakdownCard breakdown={dashboard.expenseByMember} /></> : null}
      {dashboard?.profit ? <><SectionHeader title="Profit" /><ProfitFiguresCard profit={dashboard.profit} /></> : null}
      {dashboard?.recentSales ? <><SectionHeader title="Recent sales" /><RecentSalesCard sales={dashboard.recentSales} /></> : null}
      {dashboard?.recentExpenses ? <><SectionHeader title="Recent expenses" /><RecentExpensesCard expenses={dashboard.recentExpenses} /></> : null}

      {detail ? (
        <>
          <SectionHeader title={strings.business.team} caption={`${detail.members.length} ${strings.business.members}`} />
          <Card testID="business-team">
            {detail.members.map(m => (
              <View key={m.userId} style={styles.memberRow}>
                <View style={styles.flex}>
                  <AppText>{m.name}</AppText>
                  <AppText variant="caption" color="textMuted">@{m.username}</AppText>
                </View>
                <Badge label={m.role} tone="neutral" />
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  gap: { marginTop: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.md },
});

