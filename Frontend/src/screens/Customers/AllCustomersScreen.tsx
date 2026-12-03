import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { SearchField } from '../../components/inputs/SearchField';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchBusinesses } from '../../store/actions/businessActions';
import { fetchAllCustomers } from '../../store/actions/customerActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectBusinesses } from '../../store/selectors/businessSelectors';
import { selectAllCustomers } from '../../store/selectors/customerSelectors';
import { spacing } from '../../theme/spacing';
import { formatMobile } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'AllCustomers'>;
const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/** Admin-only: the whole shared customer database with each customer's business tags. The API refuses everyone else. */
export function AllCustomersScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const entry = useAppSelector(selectAllCustomers);
  const businesses = useAppSelector(selectBusinesses);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);
  const names = useMemo(() => new Map(businesses.map(b => [b.id, b.name])), [businesses]);

  useEffect(() => {
    if (isAdmin) {
      dispatch(fetchBusinesses({ pageSize: 100 }));
    }
  }, [dispatch, isAdmin]);

  const load = useCallback(() => {
    if (isAdmin) {
      dispatch(fetchAllCustomers({ q: debounced.trim() || undefined, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, debounced, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  // Edits made on the form screen are reflected when coming back.
  useFocusEffect(
    useCallback(() => {
      if (entry?.status === 'succeeded') {
        load();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const loadMore = () => {
    if (isAdmin && entry && entry.status === 'succeeded' && entry.items.length < entry.total) {
      dispatch(fetchAllCustomers({ q: debounced.trim() || undefined, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  const items = entry?.items ?? [];
  const status = entry?.status ?? 'loading';

  return (
    <ScreenContainer padded={false}>
      <RequireAdmin fallback={<EmptyState icon="lock" title={strings.customers.adminOnly} />}>
        <View style={styles.header}>
          <SearchField value={query} onChangeText={setQuery} placeholder={strings.customers.searchPlaceholder} testID="all-customer-search" />
        </View>
        {status === 'loading' && items.length === 0 ? (
          <Loader />
        ) : status === 'failed' && items.length === 0 ? (
          <ErrorState message={entry?.error?.message} onRetry={load} />
        ) : (
          <FlatList
            testID="all-customer-list"
            data={items}
            keyExtractor={c => String(c.id)}
            contentContainerStyle={styles.content}
            ItemSeparatorComponent={ItemGap}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
            ListEmptyComponent={<EmptyState icon="users" title={debounced ? strings.customers.noMatch : strings.customers.empty} message={debounced ? undefined : strings.customers.emptyHint} />}
            renderItem={({ item }) => {
              const tagged = item.businessIds.map(id => names.get(id)).filter((n): n is string => !!n);
              return (
                <Card testID={`all-customer-${item.id}`} onPress={() => navigation.navigate('AdminCustomerForm', { customerId: item.id })}>
                  <View style={styles.row}>
                    <Avatar name={item.name} size={44} />
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong" numberOfLines={1}>
                        {item.name}
                      </AppText>
                      <AppText variant="caption" color="textMuted">
                        {formatMobile(item.mobile)}
                        {item.gstin ? ` · ${item.gstin}` : ''}
                      </AppText>
                      <AppText variant="caption" color="textMuted" numberOfLines={2}>
                        {tagged.length ? `${strings.customers.inBusinesses}: ${tagged.join(', ')}` : strings.customers.noBusinessTag}
                      </AppText>
                    </View>
                  </View>
                </Card>
              );
            }}
          />
        )}
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
