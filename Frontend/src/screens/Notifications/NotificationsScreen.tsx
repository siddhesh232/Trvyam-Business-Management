import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Loader } from '../../components/loaders/Loader';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList, MainTabParamList } from '../../navigation/types';
import { notificationService } from '../../services/notificationService';
import { useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { spacing } from '../../theme/spacing';
import type { LowStockNotice, Notifications, PaymentDueNotice } from '../../types/api';
import { toApiError } from '../../utils/apiClient';
import { formatCurrency, formatQuantity } from '../../utils/formatters';

/** What needs doing now: products running low, and customers who have not paid for a month. Tap one to act on it. */
export function NotificationsScreen() {
  const navigation = useNavigation<NavigationProp<BusinessStackParamList>>();
  const isAdmin = useAppSelector(selectIsAdmin);
  const [data, setData] = useState<Notifications | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    notificationService.get().then(setData, e => setError(toApiError(e).message));
  }, []);
  useFocusEffect(load);

  // The Admin keeps stock in the Products tab; a member uses the business's own product list.
  const openStock = (item: LowStockNotice) =>
    isAdmin
      ? (navigation as unknown as NavigationProp<MainTabParamList>).navigate('Products')
      : navigation.navigate('BusinessCatalog', { businessId: item.businessId });
  const openSale = (item: PaymentDueNotice) => navigation.navigate('SaleDetail', { businessId: item.businessId, saleId: item.saleId });

  if (!data) {
    return <ScreenContainer>{error ? <ErrorState message={error} onRetry={load} /> : <Loader />}</ScreenContainer>;
  }

  return (
    <ScreenContainer scroll>
      {data.lowStock.length === 0 && data.paymentsDue.length === 0 ? <EmptyState title={strings.notifications.empty} message={strings.notifications.emptyHint} /> : null}
      {data.lowStock.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="heading">{`${strings.notifications.lowStock} (${data.lowStock.length})`}</AppText>
          {data.lowStock.map(item => (
            <Card key={item.productId} testID={`low-stock-${item.productId}`} onPress={() => openStock(item)}>
              <AppText variant="bodyStrong">{item.productName}</AppText>
              <AppText variant="caption" color="danger">
                {strings.notifications.stockLeft(formatQuantity(item.stockQuantity), item.unit)}
              </AppText>
            </Card>
          ))}
        </View>
      ) : null}
      {data.paymentsDue.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="heading">{`${strings.notifications.paymentsDue} (${data.paymentsDue.length})`}</AppText>
          {data.paymentsDue.map(item => (
            <Card key={item.saleId} testID={`payment-due-${item.saleId}`} onPress={() => openSale(item)}>
              <AppText variant="bodyStrong">{item.customerName}</AppText>
              <AppText variant="caption" color="danger">
                {strings.notifications.due(formatCurrency(item.outstanding), item.days)}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {item.businessName}
              </AppText>
            </Card>
          ))}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, marginBottom: spacing.xl },
});
