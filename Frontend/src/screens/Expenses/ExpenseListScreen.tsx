import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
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
import { PermissionGate } from '../../components/feature-specific/PermissionGate';
import { RangeChips } from '../../components/inputs/RangeChips';
import { Loader } from '../../components/loaders/Loader';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { deleteExpense, fetchExpenses, fetchExpenseSummary } from '../../store/actions/expenseActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectExpenseEntry, selectExpenseSummary } from '../../store/selectors/expenseSelectors';
import { spacing } from '../../theme/spacing';
import type { Expense } from '../../types/api';
import { RangePreset, rangeForPreset } from '../../utils/dateUtils';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'ExpenseList'>;

const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/** Expense records the caller may see (the server limits members to their own records unless member-wise access is granted). */
export function ExpenseListScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const entry = useAppSelector(selectExpenseEntry(businessId));
  const summary = useAppSelector(selectExpenseSummary(businessId));
  const canTotal = useAppSelector(selectCan(businessId, 'ViewExpenseTotal'));
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [preset, setPreset] = useState<RangePreset>('all');
  const range = useMemo(() => rangeForPreset(preset), [preset]);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    dispatch(fetchExpenses({ businessId, ...range, page: 1, pageSize: PAGE_SIZE }));
  }, [dispatch, businessId, range]);

  useEffect(() => {
    load();
  }, [load]);

  // Totals can change after add/edit/delete, so (re)load them whenever the screen is shown and the caller may see them.
  useFocusEffect(
    useCallback(() => {
      if (canTotal) {
        dispatch(fetchExpenseSummary({ businessId, ...range }));
      }
    }, [dispatch, businessId, canTotal, range]),
  );

  const loadMore = () => {
    if (entry && entry.status === 'succeeded' && entry.items.length < entry.total) {
      dispatch(fetchExpenses({ businessId, ...range, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    const result = await dispatch(deleteExpense({ businessId, id: pendingDelete.id }));
    setDeleting(false);
    if (deleteExpense.fulfilled.match(result)) {
      setPendingDelete(null);
    } else {
      setPendingDelete(null);
      setDeleteError(result.payload?.message ?? strings.common.somethingWrong);
    }
  };

  if (!entry || (entry.status === 'loading' && entry.items.length === 0)) {
    return <Loader />;
  }
  if (entry.status === 'failed' && entry.items.length === 0) {
    const forbidden = entry.error?.status === 403;
    return <ErrorState message={forbidden ? strings.expenses.noPermission : entry.error?.message} onRetry={forbidden ? undefined : load} />;
  }

  const header = (
    <View>
      <RangeChips value={preset} onChange={setPreset} testIdPrefix="expense-range" />
      <Spacer size="md" />
      {deleteError ? <InlineMessage tone="error" message={deleteError} testID="delete-error" /> : null}
      {summary ? (
        <Card testID="expense-summary" style={styles.summary}>
          <AppText variant="caption" color="textMuted">
            {strings.expenses.total}
          </AppText>
          <AppText variant="title">{formatCurrency(summary.totalAmount)}</AppText>
          <AppText variant="caption" color="textMuted">
            {summary.count} {strings.expenses.records} · {strings.expenses.inputGst} {formatCurrency(summary.eligibleInputGst)}
          </AppText>
        </Card>
      ) : null}
      <PermissionGate businessId={businessId} permission="ViewMemberWiseExpenses">
        <PrimaryButton title={strings.expenses.memberWiseOpen} variant="secondary" onPress={() => navigation.navigate('ExpenseByMember', { businessId })} testID="open-member-wise" />
        <Spacer size="md" />
      </PermissionGate>
      <PermissionGate businessId={businessId} permission="AddExpenses">
        <PrimaryButton title={strings.expenses.add} onPress={() => navigation.navigate('ExpenseForm', { businessId })} testID="add-expense" />
        <Spacer size="md" />
      </PermissionGate>
    </View>
  );

  return (
    <ScreenContainer padded={false} edges={['left', 'right']}>
      <FlatList
        testID="expense-list"
        data={entry.items}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        ItemSeparatorComponent={ItemGap}
        ListEmptyComponent={<EmptyState title={preset === 'all' ? strings.expenses.empty : strings.expenses.noMatch} message={preset === 'all' ? strings.expenses.emptyHint : undefined} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={entry.status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <Card testID={`expense-${item.id}`} onPress={item.canEdit ? () => navigation.navigate('ExpenseForm', { businessId, expenseId: item.id }) : undefined}>
            <View style={styles.rowTop}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong" numberOfLines={2}>
                  {item.name}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {formatDate(item.expenseDate)} · {formatQuantity(item.quantity)} × {formatCurrency(item.unitPrice)}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {strings.expenses.purchasedBy} {item.purchasedByName}
                </AppText>
              </View>
              <View style={styles.amount}>
                <AppText variant="bodyStrong">{formatCurrency(item.totalAmount)}</AppText>
                {item.isInputGstEligible ? <Badge label="GST claimable" tone="info" /> : null}
              </View>
            </View>
            {item.canDelete ? (
              <Pressable testID={`delete-expense-${item.id}`} accessibilityRole="button" accessibilityLabel={`${strings.expenses.delete} ${item.name}`} onPress={() => setPendingDelete(item)} style={styles.deleteLink}>
                <AppText variant="label" color="danger">
                  {strings.expenses.delete}
                </AppText>
              </Pressable>
            ) : null}
          </Card>
        )}
      />
      <ConfirmDialog
        visible={pendingDelete !== null}
        title={strings.expenses.deleteTitle}
        message={strings.expenses.deleteBody}
        confirmLabel={strings.expenses.delete}
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  summary: { marginBottom: spacing.md },
  rowTop: { flexDirection: 'row', gap: spacing.md },
  amount: { alignItems: 'flex-end', gap: spacing.xs },
  deleteLink: { alignSelf: 'flex-start', marginTop: spacing.sm, paddingVertical: spacing.xs },
});
