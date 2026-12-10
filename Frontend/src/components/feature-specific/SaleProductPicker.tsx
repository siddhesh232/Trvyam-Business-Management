import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { InlineMessage } from '../common/InlineMessage';
import { Spacer } from '../common/Spacer';
import { CategoryPicker } from '../inputs/CategoryPicker';
import { SearchField } from '../inputs/SearchField';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { productService } from '../../services/productService';
import { spacing } from '../../theme/spacing';
import type { CatalogProduct } from '../../types/api';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import { stockLabel } from '../../utils/productForm';

interface Props {
  businessId: number;
  /** True when the member also has ViewProducts (browse the catalogue); otherwise the AddSales-only lookup is used. */
  browse: boolean;
  /** Products already on the sale (a product can be on a sale only once). */
  addedIds: number[];
  onAdd: (product: CatalogProduct) => void;
}

const RESULTS = 8;

/** Searches the business catalogue (active, mapped products). Needs ViewProducts, or AddSales / EditOwnSales through the sale lookup. Results stay local to this picker. */
export function SaleProductPicker({ businessId, browse, addedIds, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const debounced = useDebouncedValue(query);
  const [results, setResults] = useState<CatalogProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (browse ? productService.catalog : productService.saleLookup)(businessId, { q: debounced.trim() || undefined, category: category || undefined, page: 1, pageSize: RESULTS })
      .then(page => {
        if (!cancelled) {
          setResults(page.items);
          setError(null);
        }
      })
      .catch(e => {
        if (!cancelled) {
          setError(e?.message ?? strings.common.somethingWrong);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [businessId, browse, debounced, category]);

  return (
    <View testID="sale-product-picker">
      <CategoryPicker value={category} onChange={setCategory} emptyLabel={strings.products.categoryAll} testID="sale-category-filter" />
      <SearchField value={query} onChangeText={setQuery} placeholder={strings.sales.searchProducts} testID="sale-product-search" />
      <Spacer size="sm" />
      {error ? <InlineMessage tone="error" message={error} testID="sale-product-error" /> : null}
      {results && results.length === 0 && !error ? (
        <AppText variant="caption" color="textMuted" testID="sale-no-products">
          {strings.sales.noProducts}
        </AppText>
      ) : null}
      {(results ?? []).map(p => {
        const added = addedIds.includes(p.id);
        const stock = stockLabel(p.stockQuantity, p.unit, strings.products.inStock, strings.products.outOfStock);
        return (
          <View key={p.id} style={styles.result}>
            <Card testID={`sale-product-${p.id}`} onPress={added ? undefined : () => onAdd(p)}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {p.name}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {formatCurrency(p.sellingPrice)} / {p.unit} · GST {formatQuantity(p.gstRate)}%
                  </AppText>
                  {stock ? (
                    <AppText variant="caption" color={(p.stockQuantity ?? 0) <= 0 ? 'danger' : 'textMuted'} testID={`sale-product-stock-${p.id}`}>
                      {stock}
                    </AppText>
                  ) : null}
                </View>
                {added ? (
                  <AppText variant="label" color="textMuted">
                    {strings.sales.added}
                  </AppText>
                ) : null}
              </View>
            </Card>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  result: { marginBottom: spacing.sm },
});
