import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Loader } from '../../components/loaders/Loader';
import { ReasonDialog } from '../../components/modals/ReasonDialog';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { cancelInvoice, fetchInvoice } from '../../store/actions/invoiceActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectInvoiceDetail } from '../../store/selectors/invoiceSelectors';
import { invoiceFileService, PdfShareError } from '../../services/invoiceFileService';
import { whatsAppNumber } from '../../utils/whatsapp';
import { spacing } from '../../theme/spacing';
import type { InvoiceParty } from '../../types/api';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import { INVOICE_TONE } from './InvoiceListScreen';

type Props = NativeStackScreenProps<BusinessStackParamList, 'InvoiceDetail'>;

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

function Party({ title, party, testID }: { title: string; party: InvoiceParty; testID: string }) {
  return (
    <View style={styles.party} testID={testID}>
      <AppText variant="caption" color="textMuted">
        {title}
      </AppText>
      <AppText variant="bodyStrong">{party.name}</AppText>
      {party.gstin ? (
        <AppText variant="caption" color="textMuted">
          {strings.invoices.gstin}: {party.gstin}
        </AppText>
      ) : null}
      {party.address ? (
        <AppText variant="caption" color="textMuted">
          {party.address}
        </AppText>
      ) : null}
    </View>
  );
}

/** A frozen tax invoice. Every figure is the server's snapshot; the client never recomputes tax. Cancelling is Admin only. */
export function InvoiceDetailScreen({ route, navigation }: Props) {
  const { businessId, invoiceId } = route.params;
  const dispatch = useAppDispatch();
  const canView = useAppSelector(selectCan(businessId, 'ViewInvoices'));
  const isAdmin = useAppSelector(selectIsAdmin);
  const entry = useAppSelector(selectInvoiceDetail(businessId, invoiceId));
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  const load = useCallback(() => {
    if (canView) {
      dispatch(fetchInvoice({ businessId, id: invoiceId }));
    }
  }, [dispatch, businessId, invoiceId, canView]);

  useEffect(() => {
    load();
  }, [load]);

  const onCancel = async (reason: string) => {
    setBusy(true);
    setCancelError(null);
    const result = await dispatch(cancelInvoice({ businessId, id: invoiceId, body: { reason } }));
    setBusy(false);
    if (cancelInvoice.fulfilled.match(result)) {
      setCancelling(false);
      return;
    }
    setCancelError(('payload' in result && result.payload?.message) || strings.common.somethingWrong);
  };

  const onSendWhatsApp = async (invoiceNumber: string, mobile: string, customerName: string, businessName: string) => {
    if (sharing) {
      return;
    }
    setSharing(true);
    setShareError(null);
    try {
      const path = await invoiceFileService.download(businessId, invoiceId, invoiceNumber);
      const message = strings.invoices.whatsAppMessage.replace('{name}', customerName).replace('{business}', businessName).replace('{number}', invoiceNumber);
      await invoiceFileService.shareToWhatsApp(path, invoiceNumber, mobile, message);
    } catch (error) {
      setShareError(error instanceof PdfShareError && error.stage === 'share' ? strings.invoices.sharePdfOpenFailed : strings.invoices.sharePdfFailed);
    } finally {
      setSharing(false);
    }
  };

  const onSharePdf = async (invoiceNumber: string) => {
    if (sharing) {
      return;
    }
    setSharing(true);
    setShareError(null);
    try {
      const path = await invoiceFileService.download(businessId, invoiceId, invoiceNumber);
      await invoiceFileService.share(path, invoiceNumber);
    } catch (error) {
      setShareError(error instanceof PdfShareError && error.stage === 'share' ? strings.invoices.sharePdfOpenFailed : strings.invoices.sharePdfFailed);
    } finally {
      setSharing(false);
    }
  };

  if (!canView) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.invoices.noAccess} />
      </ScreenContainer>
    );
  }
  const invoice = entry?.invoice;
  if (!invoice) {
    if (entry?.status === 'failed') {
      return (
        <ScreenContainer>
          <ErrorState message={entry.error?.status === 404 ? strings.invoices.notFound : entry.error?.message} onRetry={load} />
        </ScreenContainer>
      );
    }
    return (
      <ScreenContainer>
        <Loader />
      </ScreenContainer>
    );
  }
  const snap = invoice.snapshot;
  const cancelled = invoice.status === 'Cancelled';

  return (
    <ScreenContainer scroll>
      <Card testID="invoice-summary">
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <AppText variant="heading" testID="invoice-number">
              {invoice.invoiceNumber}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {snap.docTitle}
            </AppText>
          </View>
          <Badge label={strings.invoices.status[invoice.status]} tone={INVOICE_TONE[invoice.status]} />
        </View>
        {cancelled && invoice.cancelReason ? (
          <>
            <Spacer size="sm" />
            <InlineMessage tone="error" message={`${strings.invoices.cancelledNote}: ${invoice.cancelReason}`} testID="invoice-cancel-reason" />
          </>
        ) : null}
        <Spacer size="md" />
        <Line label={strings.invoices.date} value={formatDate(invoice.invoiceDate)} />
        <Line label={strings.invoices.issuedBy} value={invoice.issuedByName} />
        {snap.placeOfSupplyState ? <Line label={strings.invoices.placeOfSupply} value={snap.placeOfSupplyState} /> : null}
        {invoice.docType !== 'Bill' ? <Line label={strings.invoices.gst} value={invoice.isInterState ? strings.invoices.interState : strings.invoices.intraState} /> : null}
        {snap.originalInvoiceNumber ? <Line label={strings.invoices.originalInvoice} value={snap.originalInvoiceNumber} /> : null}
      </Card>
      <Spacer size="md" />
      <Card testID="invoice-parties">
        <Party title={strings.invoices.seller} party={snap.seller} testID="invoice-seller" />
        <View style={styles.divider} />
        <Party title={strings.invoices.buyer} party={snap.buyer} testID="invoice-buyer" />
      </Card>
      <Spacer size="md" />
      <Card testID="invoice-lines">
        <AppText variant="bodyStrong">{strings.invoices.items}</AppText>
        {snap.lines.map(line => (
          <View key={line.no} style={styles.item} testID={`invoice-line-${line.no}`}>
            <View style={styles.flex}>
              <AppText variant="body" numberOfLines={2}>
                {line.description}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {line.hsn ? `HSN ${line.hsn} · ` : ''}
                {formatQuantity(line.quantity)} {line.unit} × {formatCurrency(line.unitPrice)}
                {line.discount > 0 ? ` − ${formatCurrency(line.discount)}` : ''} · GST {formatQuantity(line.gstRate)}%
              </AppText>
            </View>
            <AppText variant="bodyStrong">{formatCurrency(line.total)}</AppText>
          </View>
        ))}
      </Card>
      <Spacer size="md" />
      <Card testID="invoice-totals">
        <Line label={strings.invoices.subtotal} value={formatCurrency(snap.subtotal)} />
        {snap.totalDiscount > 0 ? <Line label={strings.invoices.discount} value={`− ${formatCurrency(snap.totalDiscount)}`} /> : null}
        <Line label={strings.invoices.taxable} value={formatCurrency(snap.taxable)} />
        {invoice.docType !== 'Bill' && invoice.isInterState ? <Line label={strings.invoices.igst} value={formatCurrency(invoice.igst)} testID="invoice-igst" /> : null}
        {invoice.docType !== 'Bill' && !invoice.isInterState ? <Line label={strings.invoices.cgst} value={formatCurrency(invoice.cgst)} testID="invoice-cgst" /> : null}
        {invoice.docType !== 'Bill' && !invoice.isInterState ? <Line label={strings.invoices.sgst} value={formatCurrency(invoice.sgst)} testID="invoice-sgst" /> : null}
        <View style={styles.divider} />
        <Line label={strings.invoices.total} value={formatCurrency(invoice.grandTotal)} strong testID="invoice-total" />
      </Card>
      <Spacer size="md" />
      {snap.buyer.mobile && whatsAppNumber(snap.buyer.mobile).length >= 10 ? (
        <>
          <PrimaryButton title={strings.invoices.sendWhatsApp} onPress={() => onSendWhatsApp(invoice.invoiceNumber, snap.buyer.mobile as string, snap.buyer.name, snap.seller.name)} loading={sharing} testID="invoice-send-whatsapp" />
          <Spacer size="sm" />
        </>
      ) : null}
      <PrimaryButton title={strings.invoices.sharePdf} variant={snap.buyer.mobile ? 'secondary' : 'primary'} onPress={() => onSharePdf(invoice.invoiceNumber)} loading={sharing} testID="invoice-share-pdf" />
      {shareError ? (
        <>
          <Spacer size="sm" />
          <InlineMessage tone="error" message={shareError} testID="invoice-share-error" />
        </>
      ) : null}
      <Spacer size="sm" />
      <PrimaryButton title={`${strings.invoices.sale} #${invoice.salesOrderId}`} variant="secondary" onPress={() => navigation.navigate('SaleDetail', { businessId, saleId: invoice.salesOrderId })} testID="invoice-open-sale" />
      {isAdmin && invoice.status === 'Issued' && invoice.docType !== 'CreditNote' ? (
        <>
          <Spacer size="sm" />
          <PrimaryButton
            title={strings.invoices.cancel}
            variant="ghost"
            onPress={() => {
              setCancelError(null);
              setCancelling(true);
            }}
            testID="invoice-cancel"
          />
        </>
      ) : null}
      <ReasonDialog visible={cancelling} title={strings.invoices.cancelTitle} message={strings.invoices.cancelBody} confirmLabel={strings.invoices.cancelConfirm} loading={busy} error={cancelError} onConfirm={onCancel} onCancel={() => setCancelling(false)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md },
  party: { gap: spacing.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
});
