import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Loader } from '../../components/loaders/Loader';
import { ReasonDialog } from '../../components/modals/ReasonDialog';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { fetchPayments, reversePayment } from '../../store/actions/paymentActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectPaymentEntry } from '../../store/selectors/paymentSelectors';
import { spacing } from '../../theme/spacing';
import type { PaymentRecord } from '../../types/api';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { MODE_LABELS } from '../../utils/paymentForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'PaymentList'>;
const TONE = { Unpaid: 'danger', PartiallyPaid: 'warning', Paid: 'success' } as const;
const STATUS = { Unpaid: 'Unpaid', PartiallyPaid: 'Part paid', Paid: 'Paid' } as const;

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

/** Payment history of one sale (ViewPayments). Received, outstanding and status are the server's figures. */
export function PaymentListScreen({ route, navigation }: Props) {
  const { businessId, saleId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewPayments'));
  const canRecord = useAppSelector(selectCan(businessId, 'RecordPayments'));
  const entry = useAppSelector(selectPaymentEntry(businessId, saleId));
  const [reversing, setReversing] = useState<PaymentRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [reverseError, setReverseError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchPayments({ businessId, saleId }));
    }
  }, [dispatch, businessId, saleId, canView]);

  useEffect(() => {
    load();
  }, [load]);

  const onReverse = async (reason: string) => {
    if (!reversing) {
      return;
    }
    setBusy(true);
    setReverseError(null);
    const result = await dispatch(reversePayment({ businessId, saleId, id: reversing.id, body: { reason } }));
    setBusy(false);
    if (reversePayment.fulfilled.match(result)) {
      setReversing(null);
      return;
    }
    setReverseError(('payload' in result && result.payload?.message) || strings.common.somethingWrong);
  };

  if (!canView) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.payments.noAccess} />
      </ScreenContainer>
    );
  }
  const history = entry?.history;
  if (!history) {
    return <ScreenContainer>{entry?.status === 'failed' ? <ErrorState message={entry.error?.message} onRetry={load} /> : <Loader />}</ScreenContainer>;
  }

  return (
    <ScreenContainer scroll>
      <Card testID="payment-summary">
        <View style={styles.titleRow}>
          <AppText variant="heading" style={styles.flex}>
            {strings.payments.amountDue}
          </AppText>
          <Badge label={STATUS[history.paymentStatus]} tone={TONE[history.paymentStatus]} />
        </View>
        <Spacer size="sm" />
        <Line label={strings.payments.amountDue} value={formatCurrency(history.returnedAmount > 0 ? history.netAmount : history.finalAmount)} testID="payment-due" />
        {history.returnedAmount > 0 ? <Line label={strings.payments.returned} value={formatCurrency(history.returnedAmount)} /> : null}
        <Line label={strings.payments.received} value={formatCurrency(history.totalReceived)} testID="payment-received" />
        <Line label={strings.payments.outstanding} value={formatCurrency(history.outstanding)} strong testID="payment-outstanding" />
        {history.refundDue > 0 ? <Line label={strings.payments.refundDue} value={formatCurrency(history.refundDue)} testID="payment-refund" /> : null}
      </Card>
      <Spacer size="md" />
      {canRecord && history.outstanding > 0 ? <PrimaryButton title={strings.payments.record} onPress={() => navigation.navigate('PaymentForm', { businessId, saleId })} testID="record-payment" /> : null}
      {canRecord && history.outstanding <= 0 ? (
        <AppText variant="caption" color="textMuted" testID="payment-nothing-due">
          {strings.payments.fullyPaid}
        </AppText>
      ) : null}
      <Spacer size="md" />
      {history.payments.length === 0 ? <EmptyState icon="inbox" title={strings.payments.empty} message={strings.payments.emptyHint} /> : null}
      {history.payments.map(p => {
        const isReversed = p.status === 'Reversed';
        return (
          <View key={p.id} style={styles.item}>
            <Card testID={`payment-${p.id}`}>
              <View style={styles.titleRow}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" color={isReversed ? 'textMuted' : 'text'}>
                    {formatCurrency(p.amount)} · {MODE_LABELS[p.paymentMode]}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {formatDate(p.paymentDate)} · {strings.payments.receivedBy} {p.receivedByName}
                  </AppText>
                </View>
                {isReversed ? <Badge label={strings.payments.reversed} tone="danger" /> : null}
              </View>
              {p.transactionReference ? (
                <AppText variant="caption" color="textMuted">
                  {p.transactionReference}
                </AppText>
              ) : null}
              {p.notes ? (
                <AppText variant="caption" color="textMuted">
                  {p.notes}
                </AppText>
              ) : null}
              {isReversed ? (
                <AppText variant="caption" color="danger" testID={`payment-reason-${p.id}`}>
                  {strings.payments.reversedBy} {p.reversedByName ?? '-'}: {p.reversalReason}
                </AppText>
              ) : null}
              {p.canEdit || p.canReverse ? (
                <View style={styles.actions}>
                  {p.canEdit ? (
                    <Pressable testID={`payment-edit-${p.id}`} accessibilityRole="button" accessibilityLabel={`${strings.payments.edit} ${p.id}`} onPress={() => navigation.navigate('PaymentForm', { businessId, saleId, paymentId: p.id })} hitSlop={8}>
                      <AppText variant="label" color="primary">
                        {strings.payments.edit}
                      </AppText>
                    </Pressable>
                  ) : null}
                  {p.canReverse ? (
                    <Pressable
                      testID={`payment-reverse-${p.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`${strings.payments.reverse} ${p.id}`}
                      onPress={() => {
                        setReverseError(null);
                        setReversing(p);
                      }}
                      hitSlop={8}>
                      <AppText variant="label" color="danger">
                        {strings.payments.reverse}
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </Card>
          </View>
        );
      })}
      <ReasonDialog
        visible={reversing !== null}
        title={strings.payments.reverseTitle}
        message={strings.payments.reverseBody}
        confirmLabel={strings.payments.reverseConfirm}
        loading={busy}
        error={reverseError}
        onConfirm={onReverse}
        onCancel={() => setReversing(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, gap: spacing.md },
  item: { marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.md },
});
