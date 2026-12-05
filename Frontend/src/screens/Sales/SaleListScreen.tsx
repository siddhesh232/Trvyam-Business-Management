import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Chip } from '../../components/inputs/Chip';
import { RangeChips } from '../../components/inputs/RangeChips';
import { SearchField } from '../../components/inputs/SearchField';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { fetchSales } from '../../store/actions/salesActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectSaleList } from '../../store/selectors/saleSelectors';
import { spacing } from '../../theme/spacing';
import type { PaymentStatus } from '../../types/api';
import { RangePreset, rangeForPreset } from '../../utils/dateUtils';
import { formatCurrency, formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'SaleList'>;
const PAGE_SIZE = 20;
const FILTERS: PaymentStatus[] = ['Unpaid', 'PartiallyPaid', 'Paid'];
const TONE = { Unpaid: 'danger', PartiallyPaid: 'warning', Paid: 'success' } as const;
const ItemGap = () => <Spacer size="sm" />;

/** Sales of one business (ViewSales). Amounts and payment status are the server's figures. */
export function SaleListScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewSales'));
  const canAdd = useAppSelector(selectCan(businessId, 'AddSales'));
  const entry = useAppSelector(selectSaleList(businessId));
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<PaymentStatus | undefined>(undefined);
  const [preset, setPreset] = useState<RangePreset>('all');
  const range = useMemo(() => rangeForPreset(preset), [preset]);
  const debounced = useDebouncedValue(query);
  const term = debounced.trim() || undefined;

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchSales({ businessId, q: term, paymentStatus: status, ...range, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, businessId, canView, term, status, range]);

  useEffect(() => {
    load();
  }, [load]);

  // A sale created, edited or deleted on another screen is reflected when coming back. The first load is the effect above.
  const latest = useRef({ status: entry?.status, load });
  latest.current = { status: entry?.status, load };
  useFocusEffect(
    useCallback(() => {
      if (latest.current.status === 'succeeded' || latest.current.status === 'failed') {
        latest.current.load();
      }
    }, []),
  );

  const loadMore = () => {
    if (canView && entry && entry.status === 'succeeded' && entry.items.length < entry.total) {
      dispatch(fetchSales({ businessId, q: term, paymentStatus: status, ...range, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  const addButton = canAdd ? <PrimaryButton title={strings.sales.add} onPress={() => navigation.navigate('SaleForm', { businessId })} testID="add-sale" /> : null;

  if (!canView) {
    return (
      <ScreenContainer>
        {canAdd ? (
          <>
            <InlineMessage tone="info" message={strings.sales.addOnlyHint} testID="sales-add-only" />
            <Spacer size="lg" />
            {addButton}
          </>
        ) : (
          <EmptyState icon="lock" title={strings.sales.noAccess} />
        )}
      </ScreenContainer>
    );
  }

  const items = entry?.items ?? [];
  const loadStatus = entry?.status ?? 'loading';
  const filtered = Boolean(term || status || preset !== 'all');

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <SearchField value={query} onChangeText={setQuery} placeholder={strings.sales.searchPlaceholder} testID="sale-search" />
        {addButton ? (
          <>
            <Spacer size="md" />
            {addButton}
          </>
        ) : null}
        <Spacer size="sm" />
        <View style={styles.chips}>
          <Chip label={strings.sales.filterAll} selected={!status} onPress={() => setStatus(undefined)} testID="sale-filter-all" />
          {FILTERS.map(f => (
            <Chip key={f} label={strings.sales.status[f]} selected={status === f} onPress={() => setStatus(status === f ? undefined : f)} testID={`sale-filter-${f}`} />
          ))}
        </View>
        <Spacer size="sm" />
        <RangeChips value={preset} onChange={setPreset} testIdPrefix="sale-range" />
      </View>
      {loadStatus === 'loading' && items.length === 0 ? (
        <Loader />
      ) : loadStatus === 'failed' && items.length === 0 ? (
        <ErrorState message={entry?.error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="sale-list"
          data={items}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={ItemGap}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loadStatus === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="inbox" title={filtered ? strings.sales.noMatch : strings.sales.empty} message={filtered ? undefined : strings.sales.emptyHint} />}
          renderItem={({ item }) => (
            <Card testID={`sale-${item.id}`} onPress={() => navigation.navigate('SaleDetail', { businessId, saleId: item.id })}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {item.customerName}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {formatDate(item.orderDate)} · {strings.sales.itemCount(item.itemCount)}
                  </AppText>
                  {item.outstanding > 0 ? (
                    <AppText variant="caption" color="textMuted">
                      {strings.sales.outstanding}: {formatCurrency(item.outstanding)}
                    </AppText>
                  ) : null}
                </View>
                <View style={styles.right}>
                  <AppText variant="bodyStrong">{formatCurrency(item.finalAmount)}</AppText>
                  <Badge label={strings.sales.status[item.paymentStatus]} tone={TONE[item.paymentStatus]} />
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  right: { alignItems: 'flex-end', gap: spacing.xs },
});
