import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { InlineMessage } from '../../components/common/InlineMessage';
import { Spacer } from '../../components/common/Spacer';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { issueInvoice } from '../../store/actions/invoiceActions';
import { deleteSale, fetchSale } from '../../store/actions/salesActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectSaleDetail } from '../../store/selectors/saleSelectors';
import { spacing } from '../../theme/spacing';
import { formatCurrency, formatDate, formatMobile, formatQuantity } from '../../utils/formatters';
import { buildReminderMessage, openWhatsAppChat, whatsAppNumber } from '../../utils/whatsapp';
import { selectBusinessDetail } from '../../store/selectors/businessSelectors';

type Props = NativeStackScreenProps<BusinessStackParamList, 'SaleDetail'>;
const TONE = { Unpaid: 'danger', PartiallyPaid: 'warning', Paid: 'success' } as const;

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

/** One order with its lines. Every figure shown is the server's; the client never recomputes totals, GST or outstanding. */
export function SaleDetailScreen({ route, navigation }: Props) {
  const { businessId, saleId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewSales'));
  const canPayments = useAppSelector(selectCan(businessId, 'ViewPayments'));
  const canViewInvoices = useAppSelector(selectCan(businessId, 'ViewInvoices'));
  const canIssue = useAppSelector(selectCan(businessId, 'GenerateInvoices'));
  const entry = useAppSelector(selectSaleDetail(businessId, saleId));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmIssue, setConfirmIssue] = useState(false);
  const [remindError, setRemindError] = useState<string | null>(null);
  const businessName = useAppSelector(selectBusinessDetail(businessId))?.name ?? '';
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchSale({ businessId, id: saleId }));
    }
  }, [dispatch, businessId, saleId, canView]);

  useEffect(() => {
    load();
  }, [load]);

  // An invoice issued or cancelled elsewhere changes whether the sale can be edited: refetch when coming back. The first load is the effect above.
  const latest = useRef({ status: entry?.status, load });
  latest.current = { status: entry?.status, load };
  useFocusEffect(
    useCallback(() => {
      if (latest.current.status === 'succeeded') {
        latest.current.load();
      }
    }, []),
  );

  const onIssue = async () => {
    setIssuing(true);
    setActionError(null);
    const result = await dispatch(issueInvoice({ businessId, saleId }));
    setIssuing(false);
    setConfirmIssue(false);
    if (issueInvoice.fulfilled.match(result)) {
      navigation.navigate('InvoiceDetail', { businessId, invoiceId: result.payload.id });
      return;
    }
    setActionError(('payload' in result && result.payload?.message) || strings.common.somethingWrong);
  };

  const onDelete = async () => {
    setDeleting(true);
    setActionError(null);
    const result = await dispatch(deleteSale({ businessId, id: saleId }));
    setDeleting(false);
    setConfirmDelete(false);
    if (deleteSale.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    setActionError(('payload' in result && result.payload?.message) || strings.common.somethingWrong);
  };

  if (!canView) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.sales.noAccess} />
      </ScreenContainer>
    );
  }
  const order = entry?.order;
  if (!order) {
    if (entry?.status === 'failed') {
      return (
        <ScreenContainer>
          <ErrorState message={entry.error?.status === 404 ? strings.sales.notFound : entry.error?.message} onRetry={load} />
        </ScreenContainer>
      );
    }
    return (
      <ScreenContainer>
        <Loader />
      </ScreenContainer>
    );
  }

  const onRemind = async () => {
    setRemindError(null);
    const message = buildReminderMessage({ customerName: order.customer.name, businessName, amountDue: order.outstanding, saleDate: formatDate(order.orderDate) });
    if (!(await openWhatsAppChat(order.customer.mobile, message))) {
      setRemindError(strings.sales.remindFailed);
    }
  };

  return (
    <ScreenContainer scroll>
      {actionError ? (
        <>
          <InlineMessage tone="error" message={actionError} testID="sale-action-error" />
          <Spacer size="md" />
        </>
      ) : null}
      <Card testID="sale-summary">
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={1}>
              {order.customer.name}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {formatMobile(order.customer.mobile)}
              {order.customer.gstin ? ` · ${order.customer.gstin}` : ''}
            </AppText>
          </View>
          <Badge label={strings.sales.status[order.paymentStatus]} tone={TONE[order.paymentStatus]} />
        </View>
        <Spacer size="md" />
        <Line label={strings.sales.date} value={formatDate(order.orderDate)} />
        <Line label={strings.sales.enteredBy} value={order.createdByName} />
        {order.invoiceId ? <Line label={strings.sales.invoice} value={`#${order.invoiceId}`} /> : null}
      </Card>
      <Spacer size="md" />
      <Card testID="sale-items">
        <AppText variant="bodyStrong">{strings.sales.items}</AppText>
        {order.items.map(item => (
          <View key={item.id} style={styles.item} testID={`sale-item-${item.id}`}>
            <View style={styles.flex}>
              <AppText variant="body" numberOfLines={2}>
                {item.productName}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {formatQuantity(item.quantity)} {item.unit} × {formatCurrency(item.unitPrice)}
                {item.discountAmount > 0 ? ` − ${formatCurrency(item.discountAmount)}` : ''} · GST {formatQuantity(item.gstRate)}%
              </AppText>
            </View>
            <AppText variant="bodyStrong">{formatCurrency(item.totalAmount)}</AppText>
          </View>
        ))}
      </Card>
      <Spacer size="md" />
      <Card testID="sale-totals">
        <Line label={strings.sales.subtotal} value={formatCurrency(order.subtotal)} />
        {order.discountAmount > 0 ? <Line label={strings.sales.discount} value={`− ${formatCurrency(order.discountAmount)}`} /> : null}
        <Line label={strings.sales.taxable} value={formatCurrency(order.taxableAmount)} />
        <Line label={strings.sales.gst} value={formatCurrency(order.gstAmount)} />
        <Line label={strings.sales.total} value={formatCurrency(order.finalAmount)} strong testID="sale-final" />
        <View style={styles.divider} />
        <Line label={strings.sales.received} value={formatCurrency(order.totalReceived)} />
        <Line label={strings.sales.outstanding} value={formatCurrency(order.outstanding)} strong testID="sale-outstanding" />
        {order.returnedAmount > 0 ? (
          <>
            <Line label={strings.sales.returned} value={formatCurrency(order.returnedAmount)} />
            <Line label={strings.sales.netAmount} value={formatCurrency(order.netAmount)} />
            {order.refundDue > 0 ? <Line label={strings.sales.refundDue} value={formatCurrency(order.refundDue)} /> : null}
          </>
        ) : null}
      </Card>
      {order.outstanding > 0 && whatsAppNumber(order.customer.mobile).length >= 10 ? (
        <>
          <Spacer size="md" />
          <PrimaryButton title={strings.sales.remindWhatsApp} variant="secondary" onPress={onRemind} testID="sale-remind-whatsapp" />
          {remindError ? (
            <AppText variant="caption" color="danger" testID="sale-remind-error">
              {remindError}
            </AppText>
          ) : null}
        </>
      ) : null}
      {canPayments ? (
        <>
          <Spacer size="md" />
          <PrimaryButton title={strings.payments.open} variant="secondary" onPress={() => navigation.navigate('PaymentList', { businessId, saleId })} testID="open-payments" />
        </>
      ) : null}
      <Spacer size="sm" />
      <PrimaryButton title={strings.returns.open} variant="secondary" onPress={() => navigation.navigate('ReturnList', { businessId, saleId })} testID="open-returns" />
      {order.invoiceId && canViewInvoices ? (
        <>
          <Spacer size="sm" />
          <PrimaryButton title={strings.invoices.view} variant="secondary" onPress={() => navigation.navigate('InvoiceDetail', { businessId, invoiceId: order.invoiceId as number })} testID="sale-view-invoice" />
        </>
      ) : null}
      {!order.invoiceId && canIssue ? (
        <>
          <Spacer size="sm" />
          <PrimaryButton title={strings.invoices.issue} variant="secondary" onPress={() => setConfirmIssue(true)} testID="sale-issue-invoice" />
        </>
      ) : null}
      {order.canEdit || order.canDelete ? <Spacer size="lg" /> : null}
      {order.canEdit ? <PrimaryButton title={strings.sales.edit} variant="secondary" onPress={() => navigation.navigate('SaleForm', { businessId, saleId })} testID="sale-edit" /> : null}
      {order.canEdit && order.canDelete ? <Spacer size="sm" /> : null}
      {order.canDelete ? <PrimaryButton title={strings.sales.delete} variant="ghost" onPress={() => setConfirmDelete(true)} testID="sale-delete" /> : null}
      <ConfirmDialog visible={confirmIssue} title={strings.invoices.issueTitle} message={strings.invoices.issueBody} confirmLabel={strings.invoices.issue} loading={issuing} onConfirm={onIssue} onCancel={() => setConfirmIssue(false)} />
      <ConfirmDialog visible={confirmDelete} title={strings.sales.deleteTitle} message={strings.sales.deleteBody} confirmLabel={strings.sales.delete} destructive loading={deleting} onConfirm={onDelete} onCancel={() => setConfirmDelete(false)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
});
