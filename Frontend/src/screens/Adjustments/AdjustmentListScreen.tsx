import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Loader } from '../../components/loaders/Loader';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { deleteAdjustment, fetchAdjustments } from '../../store/actions/adjustmentActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectAdjustmentList } from '../../store/selectors/adjustmentSelectors';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { spacing } from '../../theme/spacing';
import type { Adjustment } from '../../types/api';
import { DIRECTION_LABELS, TYPE_LABELS } from '../../utils/adjustmentForm';
import { formatCurrency, formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'AdjustmentList'>;
const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/** Other income, losses and corrections of one business (Admin). Whether each one adds to or lowers profit is the server's signed amount. */
export function AdjustmentListScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const entry = useAppSelector(selectAdjustmentList(businessId));
  const [deleting, setDeleting] = useState<Adjustment | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (isAdmin) {
      dispatch(fetchAdjustments({ businessId, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, businessId, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  // A new adjustment from the form is shown at once; refetch when coming back for the server's order. The first load is the effect above.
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
    if (isAdmin && entry && entry.status === 'succeeded' && entry.items.length < entry.total) {
      dispatch(fetchAdjustments({ businessId, page: entry.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  const onDelete = async () => {
    if (!deleting) {
      return;
    }
    setBusy(true);
    setActionError(null);
    const result = await dispatch(deleteAdjustment({ businessId, id: deleting.id }));
    setBusy(false);
    setDeleting(null);
    if (!deleteAdjustment.fulfilled.match(result)) {
      setActionError(('payload' in result && result.payload?.message) || strings.common.somethingWrong);
    }
  };

  if (!isAdmin) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.adjustments.adminOnly} />
      </ScreenContainer>
    );
  }
  const items = entry?.items ?? [];
  const loadStatus = entry?.status ?? 'loading';

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <InlineMessage tone="info" message={strings.adjustments.note} />
        <Spacer size="md" />
        <PrimaryButton title={strings.adjustments.add} onPress={() => navigation.navigate('AdjustmentForm', { businessId })} testID="add-adjustment" />
        {actionError ? (
          <>
            <Spacer size="md" />
            <InlineMessage tone="error" message={actionError} testID="adjustment-action-error" />
          </>
        ) : null}
      </View>
      {loadStatus === 'loading' && items.length === 0 ? (
        <Loader />
      ) : loadStatus === 'failed' && items.length === 0 ? (
        <ErrorState message={entry?.error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="adjustment-list"
          data={items}
          keyExtractor={a => String(a.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={ItemGap}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={loadStatus === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="inbox" title={strings.adjustments.empty} message={strings.adjustments.emptyHint} />}
          renderItem={({ item }) => (
            <Card testID={`adjustment-${item.id}`}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={2}>
                    {item.description}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {TYPE_LABELS[item.type]} · {formatDate(item.adjustmentDate)} · {DIRECTION_LABELS[item.direction]}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {strings.adjustments.enteredBy} {item.createdByName}
                  </AppText>
                </View>
                <AppText variant="bodyStrong" color={item.signedAmount < 0 ? 'danger' : 'success'} testID={`adjustment-amount-${item.id}`}>
                  {item.signedAmount < 0 ? '− ' : '+ '}
                  {formatCurrency(Math.abs(item.signedAmount))}
                </AppText>
              </View>
              <Pressable
                testID={`adjustment-delete-${item.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${strings.adjustments.delete} ${item.id}`}
                onPress={() => {
                  setActionError(null);
                  setDeleting(item);
                }}
                hitSlop={8}
                style={styles.delete}>
                <AppText variant="label" color="danger">
                  {strings.adjustments.delete}
                </AppText>
              </Pressable>
            </Card>
          )}
        />
      )}
      <ConfirmDialog visible={deleting !== null} title={strings.adjustments.deleteTitle} message={strings.adjustments.deleteBody} confirmLabel={strings.adjustments.delete} destructive loading={busy} onConfirm={onDelete} onCancel={() => setDeleting(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  delete: { alignSelf: 'flex-start', marginTop: spacing.md },
});
