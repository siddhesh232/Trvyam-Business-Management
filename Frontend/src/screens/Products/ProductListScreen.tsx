import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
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
import type { ProductStackParamList } from '../../navigation/types';
import { fetchProducts } from '../../store/actions/productActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectProductState } from '../../store/selectors/productSelectors';
import { spacing } from '../../theme/spacing';
import { formatCurrency } from '../../utils/formatters';
import { stockLabel } from '../../utils/productForm';

type Props = NativeStackScreenProps<ProductStackParamList, 'ProductList'>;
const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/** Admin-only catalogue. The API refuses everyone else; the tab and this screen are also hidden from them. */
export function ProductListScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const { items, status, error, page, total } = useAppSelector(selectProductState);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);

  const load = useCallback(() => {
    if (isAdmin) {
      dispatch(fetchProducts({ q: debounced.trim() || undefined, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, debounced, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  // Edits made on the form screen are reflected when coming back.
  useFocusEffect(
    useCallback(() => {
      if (status === 'succeeded') {
        load();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const loadMore = () => {
    if (isAdmin && status === 'succeeded' && items.length < total) {
      dispatch(fetchProducts({ q: debounced.trim() || undefined, page: page + 1, pageSize: PAGE_SIZE }));
    }
  };

  return (
    <ScreenContainer padded={false}>
      <RequireAdmin fallback={<EmptyState icon="lock" title={strings.products.adminOnly} />}>
        <View style={styles.header}>
          <AppText variant="title">{strings.products.title}</AppText>
          <Spacer size="md" />
          <SearchField value={query} onChangeText={setQuery} placeholder={strings.products.searchPlaceholder} testID="product-search" />
          <Spacer size="md" />
          <PrimaryButton title={strings.products.add} onPress={() => navigation.navigate('ProductForm', {})} testID="add-product" />
        </View>
        {(status === 'loading' || status === 'idle') && items.length === 0 ? (
          <Loader />
        ) : status === 'failed' && items.length === 0 ? (
          <ErrorState message={error?.message} onRetry={load} />
        ) : (
          <FlatList
            testID="product-list"
            data={items}
            keyExtractor={p => String(p.id)}
            contentContainerStyle={styles.content}
            ItemSeparatorComponent={ItemGap}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
            ListEmptyComponent={<EmptyState icon="package" title={debounced ? strings.products.noMatch : strings.products.empty} message={debounced ? undefined : strings.products.emptyHint} />}
            renderItem={({ item }) => (
              <Card testID={`product-${item.id}`} onPress={() => navigation.navigate('ProductForm', { productId: item.id })}>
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
                      {strings.products.cost} {formatCurrency(item.purchasePrice)} · {strings.products.gst} {item.gstRate}%
                    </AppText>
                    {stockLabel(item.stockQuantity, item.unit, strings.products.inStock, strings.products.outOfStock) ? (
                      <AppText variant="caption" color={(item.stockQuantity ?? 0) <= 0 ? 'danger' : 'textMuted'} testID={`product-stock-${item.id}`}>
                        {stockLabel(item.stockQuantity, item.unit, strings.products.inStock, strings.products.outOfStock)}
                      </AppText>
                    ) : null}
                  </View>
                  <View style={styles.price}>
                    <AppText variant="bodyStrong">{formatCurrency(item.sellingPrice)}</AppText>
                    <AppText variant="caption" color="textMuted">
                      {strings.products.perUnit} {item.unit}
                    </AppText>
                    {!item.isActive ? <Badge label={strings.products.inactive} tone="warning" /> : null}
                  </View>
                </View>
              </Card>
            )}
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
  price: { alignItems: 'flex-end', gap: spacing.xs },
});
