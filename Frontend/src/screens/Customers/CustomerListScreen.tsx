import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { SearchField } from '../../components/inputs/SearchField';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { fetchCustomers } from '../../store/actions/customerActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectCustomerEntry } from '../../store/selectors/customerSelectors';
import { spacing } from '../../theme/spacing';
import { formatMobile } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'CustomerList'>;
const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/**
 * Customers tagged to this business. The list needs ViewCustomers; a member who may only add still gets the Add button
 * (the server enforces every permission, this only avoids requests that would be refused).
 */
export function CustomerListScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewCustomers'));
  const canAdd = useAppSelector(selectCan(businessId, 'AddCustomers'));
  const canEdit = useAppSelector(selectCan(businessId, 'EditCustomers'));
  const entry = useAppSelector(selectCustomerEntry(businessId));
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchCustomers({ businessId, q: debounced.trim() || undefined, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, businessId, canView, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  // A customer added or edited on the form screen is reflected when coming back (e.g. filtered by a search term).
  useFocusEffect(
    useCallback(() => {
      if (entry?.status === 'succeeded') {
        load();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const loadMore = () => {
    if (canView && entry && entry.status === 'succeeded' && entry.items.length < entry.total) {
      dispatch(fetchCustomers({ businessId, q: debounced.trim() || undefined, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  if (!canView && !canAdd) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.customers.noAccess} />
      </ScreenContainer>
    );
  }

  const addButton = canAdd ? <PrimaryButton title={strings.customers.add} onPress={() => navigation.navigate('CustomerForm', { businessId })} testID="add-customer" /> : null;

  if (!canView) {
    return (
      <ScreenContainer>
        <InlineMessage tone="info" message={strings.customers.addOnlyHint} testID="customers-add-only" />
        <Spacer size="lg" />
        {addButton}
      </ScreenContainer>
    );
  }

  const items = entry?.items ?? [];
  const status = entry?.status ?? 'loading';

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <SearchField value={query} onChangeText={setQuery} placeholder={strings.customers.searchPlaceholder} testID="customer-search" />
        {addButton ? (
          <>
            <Spacer size="md" />
            {addButton}
          </>
        ) : null}
      </View>
      {status === 'loading' && items.length === 0 ? (
        <Loader />
      ) : status === 'failed' && items.length === 0 ? (
        <ErrorState message={entry?.error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="customer-list"
          data={items}
          keyExtractor={c => String(c.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={ItemGap}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="users" title={debounced ? strings.customers.noMatch : strings.customers.empty} message={debounced ? undefined : strings.customers.emptyHint} />}
          renderItem={({ item }) => (
            <Card testID={`customer-${item.id}`} onPress={canEdit ? () => navigation.navigate('CustomerForm', { businessId, customerId: item.id }) : undefined}>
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
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
