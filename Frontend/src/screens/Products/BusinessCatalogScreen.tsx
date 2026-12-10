import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { SearchField } from '../../components/inputs/SearchField';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { fetchCatalog } from '../../store/actions/productActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan, selectCanAny } from '../../store/selectors/businessSelectors';
import { selectCatalogEntry } from '../../store/selectors/productSelectors';
import { spacing } from '../../theme/spacing';
import { formatCurrency } from '../../utils/formatters';
import { stockLabel } from '../../utils/productForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'BusinessCatalog'>;
const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/**
 * What this business can sell (active, mapped products), with stock. Selling prices only: the cost price never leaves
 * the server for non-Admins. Opens with ViewProducts, AddProducts or EditProducts (the server checks the same);
 * AddProducts shows "Add product", EditProducts makes each product open its edit form.
 */
export function BusinessCatalogScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCanAny(businessId, ['ViewProducts', 'AddProducts', 'EditProducts']));
  const canAdd = useAppSelector(selectCan(businessId, 'AddProducts'));
  const canEdit = useAppSelector(selectCan(businessId, 'EditProducts'));
  const entry = useAppSelector(selectCatalogEntry(businessId));
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchCatalog({ businessId, q: debounced.trim() || undefined, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, businessId, canView, debounced]);

  // Also reloads when coming back from the add/edit form.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const loadMore = () => {
    if (canView && entry && entry.status === 'succeeded' && entry.items.length < entry.total) {
      dispatch(fetchCatalog({ businessId, q: debounced.trim() || undefined, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  if (!canView) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.products.noAccess} />
      </ScreenContainer>
    );
  }

  const items = entry?.items ?? [];
  const status = entry?.status ?? 'loading';

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <SearchField value={query} onChangeText={setQuery} placeholder={strings.products.searchPlaceholder} testID="catalog-search" />
        {canAdd ? (
          <>
            <Spacer size="md" />
            <PrimaryButton title={strings.products.add} onPress={() => navigation.navigate('BusinessProductForm', { businessId })} testID="catalog-add-product" />
          </>
        ) : null}
      </View>
      {status === 'loading' && items.length === 0 ? (
        <Loader />
      ) : status === 'failed' && items.length === 0 ? (
        <ErrorState message={entry?.error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="catalog-list"
          data={items}
          keyExtractor={p => String(p.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={ItemGap}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="package" title={debounced ? strings.products.noMatch : strings.products.catalogEmpty} message={debounced ? undefined : canAdd ? strings.products.catalogEmptyHintAdd : strings.products.catalogEmptyHint} />}
          renderItem={({ item }) => (
            <Card testID={`catalog-${item.id}`} onPress={canEdit ? () => navigation.navigate('BusinessProductForm', { businessId, productId: item.id }) : undefined}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    {item.sku}
                    {item.category ? ` · ${item.category}` : ''}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {strings.products.gst} {item.gstRate}%{item.hsnCode ? ` · HSN ${item.hsnCode}` : ''}
                  </AppText>
                  {stockLabel(item.stockQuantity, item.unit, strings.products.inStock, strings.products.outOfStock) ? (
                    <AppText variant="caption" color={(item.stockQuantity ?? 0) <= 0 ? 'danger' : 'textMuted'} testID={`catalog-stock-${item.id}`}>
                      {stockLabel(item.stockQuantity, item.unit, strings.products.inStock, strings.products.outOfStock)}
                    </AppText>
                  ) : null}
                </View>
                <View style={styles.price}>
                  <AppText variant="bodyStrong">{formatCurrency(item.sellingPrice)}</AppText>
                  <AppText variant="caption" color="textMuted">
                    {strings.products.perUnit} {item.unit}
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
  price: { alignItems: 'flex-end', gap: spacing.xs },
});
