import React, { useCallback, useEffect } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { BusinessCard } from '../../components/cards/BusinessCard';
import { Card } from '../../components/cards/Card';
import { StatCard } from '../../components/cards/StatCard';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useOpenBusiness } from '../../hooks/useOpenBusiness';
import { fetchBusinesses } from '../../store/actions/businessActions';
import { fetchConsolidatedDashboard } from '../../store/actions/dashboardActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin, selectUser } from '../../store/selectors/authSelectors';
import { selectBusinessError, selectBusinesses, selectBusinessStatus } from '../../store/selectors/businessSelectors';
import { selectConsolidated, selectDashboardError, selectDashboardStatus } from '../../store/selectors/dashboardSelectors';
import { spacing } from '../../theme/spacing';
import { formatCurrency } from '../../utils/formatters';

/** Admin: consolidated figures across all businesses. Members: the businesses they are assigned to. */
const ItemGap = () => <Spacer size="sm" />;

export function DashboardScreen() {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const user = useAppSelector(selectUser);

  const load = useCallback(() => {
    if (isAdmin) {
      dispatch(fetchConsolidatedDashboard());
    } else {
      dispatch(fetchBusinesses());
    }
  }, [dispatch, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScreenContainer padded={false}>
      <View style={styles.greeting}>
        <AppText color="textMuted">Hello,</AppText>
        <AppText variant="title">{user?.name ?? ''}</AppText>
      </View>
      {isAdmin ? <AdminDashboard onRefresh={load} /> : <MemberDashboard onRefresh={load} />}
    </ScreenContainer>
  );
}

function AdminDashboard({ onRefresh }: { onRefresh: () => void }) {
  const openBusiness = useOpenBusiness();
  const data = useAppSelector(selectConsolidated);
  const status = useAppSelector(selectDashboardStatus);
  const error = useAppSelector(selectDashboardError);

  if (status === 'loading' && !data) {
    return <Loader />;
  }
  if (status === 'failed' && !data) {
    return <ErrorState message={error?.message} onRetry={onRefresh} />;
  }
  if (!data) {
    return null;
  }

  return (
    <FlatList
      testID="admin-dashboard"
      data={data.businesses}
      keyExtractor={row => String(row.businessId)}
      refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={onRefresh} tintColor={colors.primary} />}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <View style={styles.statsBlock}>
          <AppText variant="heading">{strings.dashboard.consolidated}</AppText>
          <View style={styles.grid}>
            <StatCard testID="stat-net-sales" label="Net sales" value={formatCurrency(data.sales.netSales)} />
            <StatCard testID="stat-net-profit" label="Net profit" value={formatCurrency(data.profit.netProfit)} tone={data.profit.netProfit < 0 ? 'danger' : 'success'} />
            <StatCard testID="stat-expenses" label="Expenses" value={formatCurrency(data.expenses.totalExpenses)} />
            <StatCard testID="stat-received" label="Received" value={formatCurrency(data.payments.amountReceived)} />
            <StatCard testID="stat-outstanding" label="Outstanding" value={formatCurrency(data.payments.outstandingAmount)} tone="warning" />
            <StatCard testID="stat-customers" label="Customers" value={String(data.totalCustomers)} hint={`${data.businessCount} businesses`} />
          </View>
          <AppText variant="caption" color="textMuted">
            Net profit excludes GST collected and recoverable input GST. Final accounting should be validated with your accountant.
          </AppText>
          <Spacer size="lg" />
          <AppText variant="heading">By business</AppText>
        </View>
      }
      ItemSeparatorComponent={ItemGap}
      ListEmptyComponent={<EmptyState message="Create your first business from the Businesses tab." />}
      renderItem={({ item }) => (
        <Card testID={`summary-${item.businessId}`} onPress={() => openBusiness(item.businessId, item.name)}>
          <AppText variant="bodyStrong">{item.name}</AppText>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color="textMuted">Net sales</AppText>
            <AppText variant="caption">{formatCurrency(item.netSales)}</AppText>
          </View>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color="textMuted">Net profit</AppText>
            <AppText variant="caption" color={item.netProfit < 0 ? 'danger' : 'success'}>{formatCurrency(item.netProfit)}</AppText>
          </View>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color="textMuted">Outstanding</AppText>
            <AppText variant="caption">{formatCurrency(item.outstandingAmount)}</AppText>
          </View>
        </Card>
      )}
    />
  );
}

function MemberDashboard({ onRefresh }: { onRefresh: () => void }) {
  const openBusiness = useOpenBusiness();
  const items = useAppSelector(selectBusinesses);
  const status = useAppSelector(selectBusinessStatus);
  const error = useAppSelector(selectBusinessError);

  if (status === 'loading' && items.length === 0) {
    return <Loader />;
  }
  if (status === 'failed' && items.length === 0) {
    return <ErrorState message={error?.message} onRetry={onRefresh} />;
  }
  return (
    <FlatList
      testID="member-dashboard"
      data={items}
      keyExtractor={b => String(b.id)}
      refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={onRefresh} tintColor={colors.primary} />}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={<AppText variant="heading" style={styles.sectionTitle}>{strings.dashboard.myBusinesses}</AppText>}
      ItemSeparatorComponent={ItemGap}
      ListEmptyComponent={<EmptyState message="You have not been assigned to a business yet. Ask the Admin to add you." />}
      renderItem={({ item }) => <BusinessCard business={item} onPress={() => openBusiness(item.id, item.name)} />}
    />
  );
}

const styles = StyleSheet.create({
  greeting: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  statsBlock: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  sectionTitle: { marginBottom: spacing.md },
});
