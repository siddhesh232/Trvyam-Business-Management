import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Chip } from '../../components/inputs/Chip';
import { Loader } from '../../components/loaders/Loader';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { fetchExpensesByMember } from '../../store/actions/expenseActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectExpensesByMember } from '../../store/selectors/expenseSelectors';
import { spacing } from '../../theme/spacing';
import type { ExpenseBasis } from '../../types/api';
import { formatCurrency } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'ExpenseByMember'>;

/**
 * Totals per member, grouped by who PURCHASED the item or who ENTERED the record. Needs ViewMemberWiseExpenses; the request
 * is not made without it (the server returns nothing per-member to anyone else anyway).
 */
export function ExpenseByMemberScreen({ route }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const allowed = useAppSelector(selectCan(businessId, 'ViewMemberWiseExpenses'));
  const data = useAppSelector(selectExpensesByMember(businessId));
  const [basis, setBasis] = useState<ExpenseBasis>('PurchasedBy');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(async () => {
    if (!allowed) {
      return;
    }
    setLoading(true);
    setError(null);
    const result = await dispatch(fetchExpensesByMember({ businessId, basis }));
    setLoading(false);
    if (fetchExpensesByMember.rejected.match(result)) {
      setError(result.payload?.message ?? strings.common.somethingWrong);
    }
  }, [dispatch, businessId, basis, allowed]);

  useEffect(() => {
    load();
  }, [load]);

  if (!allowed) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.expenses.memberNoAccess} />
      </ScreenContainer>
    );
  }

  // A stale result for the other basis must never be shown under the wrong tab.
  const current = data && data.basis === basis ? data : undefined;

  return (
    <ScreenContainer scroll>
      <View style={styles.chips}>
        <Chip label={strings.expenses.basisPurchased} selected={basis === 'PurchasedBy'} onPress={() => setBasis('PurchasedBy')} testID="basis-purchased" />
        <Chip label={strings.expenses.basisEntered} selected={basis === 'CreatedBy'} onPress={() => setBasis('CreatedBy')} testID="basis-entered" />
      </View>
      {loading && !current ? (
        <Loader />
      ) : error && !current ? (
        <ErrorState message={error} onRetry={load} />
      ) : current ? (
        <>
          <Card testID="member-grand-total" style={styles.total}>
            <AppText variant="caption" color="textMuted">
              {current.basisLabel}
            </AppText>
            <AppText variant="title">{formatCurrency(current.grandTotal)}</AppText>
            <AppText variant="caption" color="textMuted">
              {strings.expenses.memberGrandTotal}
            </AppText>
          </Card>
          {current.rows.length === 0 ? (
            <EmptyState icon="inbox" title={strings.expenses.memberEmpty} />
          ) : (
            current.rows.map(row => (
              <View key={row.userId}>
                <Card testID={`member-row-${row.userId}`}>
                  <View style={styles.row}>
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong" numberOfLines={1}>
                        {row.name}
                      </AppText>
                      <AppText variant="caption" color="textMuted">
                        {row.count} {strings.expenses.memberRecords}
                      </AppText>
                    </View>
                    <AppText variant="bodyStrong">{formatCurrency(row.totalAmount)}</AppText>
                  </View>
                </Card>
                <Spacer size="sm" />
              </View>
            ))
          )}
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  total: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
