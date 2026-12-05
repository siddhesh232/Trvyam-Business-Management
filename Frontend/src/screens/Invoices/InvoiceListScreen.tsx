import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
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
import { fetchInvoices } from '../../store/actions/invoiceActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectInvoiceList } from '../../store/selectors/invoiceSelectors';
import { spacing } from '../../theme/spacing';
import type { InvoiceStatus } from '../../types/api';
import { RangePreset, rangeForPreset } from '../../utils/dateUtils';
import { formatCurrency, formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'InvoiceList'>;
const PAGE_SIZE = 20;
const FILTERS: InvoiceStatus[] = ['Issued', 'Cancelled'];
export const INVOICE_TONE = { Issued: 'success', Cancelled: 'danger', Amended: 'warning' } as const;
const ItemGap = () => <Spacer size="sm" />;

/** Invoices of one business (ViewInvoices). Numbers, dates, amounts and status are the server's. */
export function InvoiceListScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewInvoices'));
  const entry = useAppSelector(selectInvoiceList(businessId));
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<InvoiceStatus | undefined>(undefined);
  const [preset, setPreset] = useState<RangePreset>('all');
  const range = useMemo(() => rangeForPreset(preset), [preset]);
  const debounced = useDebouncedValue(query);
  const term = debounced.trim() || undefined;

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchInvoices({ businessId, q: term, status, ...range, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, businessId, canView, term, status, range]);

  useEffect(() => {
    load();
  }, [load]);

  // An invoice issued or cancelled on another screen is reflected when coming back. The first load is the effect above.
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
      dispatch(fetchInvoices({ businessId, q: term, status, ...range, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  if (!canView) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.invoices.noAccess} />
      </ScreenContainer>
    );
  }

  const items = entry?.items ?? [];
  const loadStatus = entry?.status ?? 'loading';
  const filtered = Boolean(term || status || preset !== 'all');

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <SearchField value={query} onChangeText={setQuery} placeholder={strings.invoices.searchPlaceholder} testID="invoice-search" />
        <Spacer size="sm" />
        <View style={styles.chips}>
          <Chip label={strings.invoices.filterAll} selected={!status} onPress={() => setStatus(undefined)} testID="invoice-filter-all" />
          {FILTERS.map(f => (
            <Chip key={f} label={strings.invoices.status[f]} selected={status === f} onPress={() => setStatus(status === f ? undefined : f)} testID={`invoice-filter-${f}`} />
          ))}
        </View>
        <Spacer size="sm" />
        <RangeChips value={preset} onChange={setPreset} testIdPrefix="invoice-range" />
      </View>
      {loadStatus === 'loading' && items.length === 0 ? (
        <Loader />
      ) : loadStatus === 'failed' && items.length === 0 ? (
        <ErrorState message={entry?.error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="invoice-list"
          data={items}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={ItemGap}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loadStatus === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="inbox" title={filtered ? strings.invoices.noMatch : strings.invoices.empty} message={filtered ? undefined : strings.invoices.emptyHint} />}
          renderItem={({ item }) => (
            <Card testID={`invoice-${item.id}`} onPress={() => navigation.navigate('InvoiceDetail', { businessId, invoiceId: item.id })}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {item.invoiceNumber}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    {item.customerName} · {formatDate(item.invoiceDate)}
                  </AppText>
                </View>
                <View style={styles.right}>
                  <AppText variant="bodyStrong">{formatCurrency(item.grandTotal)}</AppText>
                  <Badge label={strings.invoices.status[item.status]} tone={INVOICE_TONE[item.status]} />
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
