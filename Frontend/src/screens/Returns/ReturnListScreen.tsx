import React, { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Loader } from '../../components/loaders/Loader';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { fetchReturns } from '../../store/actions/returnActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectReturnEntry } from '../../store/selectors/returnSelectors';
import { spacing } from '../../theme/spacing';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';

type Props = NativeStackScreenProps<BusinessStackParamList, 'ReturnList'>;

function Line({ label, value, strong, testID }: { label: string; value: string; strong?: boolean; testID?: string }) {
  return (
    <View style={styles.line}>
      <AppText variant={strong ? 'bodyStrong' : 'body'} color={strong ? 'text' : 'textMuted'}>
        {label}
      </AppText>
      <AppText variant={strong ? 'bodyStrong' : 'body'} testID={testID}>
        {value}
      </AppText>
    </View>
  );
}

/** Returns recorded against one sale (ViewSales). Only the Admin can record one. Amounts are the server's. */
export function ReturnListScreen({ route, navigation }: Props) {
  const { businessId, saleId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewSales'));
  const isAdmin = useAppSelector(selectIsAdmin);
  const entry = useAppSelector(selectReturnEntry(businessId, saleId));

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchReturns({ businessId, saleId }));
    }
  }, [dispatch, businessId, saleId, canView]);

  useEffect(() => {
    load();
  }, [load]);

  // A return recorded on the next screen is shown right away; refetch when coming back for the server's list. The first load is the effect above.
  const latest = useRef({ status: entry?.status, load });
  latest.current = { status: entry?.status, load };
  useFocusEffect(
    useCallback(() => {
      if (latest.current.status === 'succeeded') {
        latest.current.load();
      }
    }, []),
  );

  if (!canView) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.returns.noAccess} />
      </ScreenContainer>
    );
  }
  if (!entry || (entry.status !== 'succeeded' && entry.items.length === 0)) {
    return <ScreenContainer>{entry?.status === 'failed' ? <ErrorState message={entry.error?.message} onRetry={load} /> : <Loader />}</ScreenContainer>;
  }

  return (
    <ScreenContainer scroll>
      {isAdmin ? <PrimaryButton title={strings.returns.add} onPress={() => navigation.navigate('ReturnForm', { businessId, saleId })} testID="add-return" /> : null}
      <Spacer size="md" />
      {entry.items.length === 0 ? <EmptyState icon="inbox" title={strings.returns.empty} message={strings.returns.emptyHint} /> : null}
      {entry.items.map(r => (
        <View key={r.id} style={styles.item}>
          <Card testID={`return-${r.id}`}>
            <AppText variant="bodyStrong">{formatDate(r.returnDate)}</AppText>
            <AppText variant="caption" color="textMuted">
              {strings.returns.returnedBy} {r.createdByName}
            </AppText>
            {r.reason ? (
              <AppText variant="caption" color="textMuted" testID={`return-reason-${r.id}`}>
                {r.reason}
              </AppText>
            ) : null}
            {r.items.map(i => (
              <View key={i.salesOrderItemId} style={styles.row} testID={`return-${r.id}-item-${i.salesOrderItemId}`}>
                <AppText variant="body" style={styles.flex} numberOfLines={2}>
                  {i.productName} × {formatQuantity(i.quantity)}
                </AppText>
                <AppText variant="body">{formatCurrency(i.taxableAmount + i.gstAmount)}</AppText>
              </View>
            ))}
            <Spacer size="sm" />
            <Line label={strings.returns.taxable} value={formatCurrency(r.taxableAmount)} />
            <Line label={strings.returns.gst} value={formatCurrency(r.gstAmount)} />
            <Line label={strings.returns.total} value={formatCurrency(r.totalAmount)} strong testID={`return-total-${r.id}`} />
            {r.creditNoteNumber ? (
              <AppText variant="caption" color="textMuted" testID={`return-credit-note-${r.id}`}>
                {strings.returns.creditNote}: {r.creditNoteNumber}
              </AppText>
            ) : null}
          </Card>
        </View>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  item: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.sm },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, gap: spacing.md },
});
