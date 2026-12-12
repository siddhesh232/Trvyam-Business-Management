import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { SaleCustomerPicker } from '../../components/feature-specific/SaleCustomerPicker';
import { SaleProductPicker } from '../../components/feature-specific/SaleProductPicker';
import { LabeledInput } from '../../components/inputs/LabeledInput';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { createSale, updateSale } from '../../store/actions/salesActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectBusinessDetail, selectCan } from '../../store/selectors/businessSelectors';
import { selectSaleDetail } from '../../store/selectors/saleSelectors';
import { spacing } from '../../theme/spacing';
import type { CatalogProduct, Customer } from '../../types/api';
import { formatCurrency, formatMobile, formatQuantity } from '../../utils/formatters';
import { draftFromOrder, emptySaleDraft, firstServerMessage, lineFromProduct, SaleDraft, SaleFormErrors, SaleLineDraft, toCreateSaleRequest, toUpdateSaleRequest, validateSale } from '../../utils/saleForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'SaleForm'>;

/**
 * Create a sale (customer + catalogue products) or edit one. This form collects only what the person typed: the server
 * prices every line, spreads discounts, adds GST and returns the totals, so no money is calculated here.
 */
export function SaleFormScreen({ route, navigation }: Props) {
  const { businessId, saleId } = route.params;
  const editing = saleId !== undefined;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(s => s.auth.user?.role === 'Admin');
  const canViewCustomers = useAppSelector(selectCan(businessId, 'ViewCustomers'));
  const canAddCustomers = useAppSelector(selectCan(businessId, 'AddCustomers'));
  const canViewProducts = useAppSelector(selectCan(businessId, 'ViewProducts'));
  const existing = useAppSelector(selectSaleDetail(businessId, saleId ?? -1))?.order ?? null;

  const business = useAppSelector(selectBusinessDetail(businessId));
  const unregistered = !!business && !business.gstNumber;
  // A business without a GSTIN starts with non-GST bills; a registered one can only be switched by the Admin.
  const [draft, setDraft] = useState<SaleDraft>(() => (existing ? draftFromOrder(existing, isAdmin) : { ...emptySaleDraft(), withoutGst: unregistered }));
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [errors, setErrors] = useState<SaleFormErrors | null>(null);
  const [customerError, setCustomerError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const addedIds = useMemo(() => draft.lines.map(l => l.productId), [draft.lines]);

  if (editing && !existing) {
    return <ErrorState message={strings.sales.notFound} />;
  }
  if (existing && !existing.canEdit) {
    return (
      <ScreenContainer>
        <InlineMessage tone="info" message={strings.sales.cannotChange} testID="sale-cannot-change" />
      </ScreenContainer>
    );
  }

  const setLine = (productId: number, patch: Partial<SaleLineDraft>) => setDraft(d => ({ ...d, lines: d.lines.map(l => (l.productId === productId ? { ...l, ...patch } : l)) }));
  const addProduct = (product: CatalogProduct) => setDraft(d => (d.lines.some(l => l.productId === product.id) ? d : { ...d, lines: [...d.lines, lineFromProduct(product)] }));
  const removeLine = (productId: number) => setDraft(d => ({ ...d, lines: d.lines.filter(l => l.productId !== productId) }));

  const onSave = async () => {
    setFormError(null);
    setCustomerError(undefined);
    const found = validateSale(draft, { isAdmin });
    setErrors(found);
    const missingCustomer = !editing && !customer;
    if (missingCustomer) {
      setCustomerError(strings.sales.chooseCustomer);
    }
    if (found || missingCustomer) {
      return;
    }
    setSubmitting(true);
    const result = editing ? await dispatch(updateSale({ businessId, id: saleId, body: toUpdateSaleRequest(draft, isAdmin) })) : await dispatch(createSale({ businessId, body: toCreateSaleRequest(draft, customer!.id, isAdmin) }));
    setSubmitting(false);
    if (createSale.fulfilled.match(result)) {
      navigation.replace('SaleDetail', { businessId, saleId: result.payload.id });
      return;
    }
    if (updateSale.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    const error = 'payload' in result ? result.payload : undefined;
    setFormError(firstServerMessage(error?.fieldErrors) ?? error?.message ?? strings.common.somethingWrong);
  };

  return (
    <ScreenContainer scroll>
      {formError ? (
        <>
          <InlineMessage tone="error" message={formError} testID="sale-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}

      {!editing ? (
        <View style={styles.section}>
          <AppText variant="heading" style={styles.title}>
            {strings.sales.customerSection}
          </AppText>
          {customer ? (
            <Card testID="sale-customer-selected">
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {customer.name}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {formatMobile(customer.mobile)}
                  </AppText>
                </View>
                <Pressable testID="sale-customer-change" accessibilityRole="button" accessibilityLabel={strings.sales.change} onPress={() => setCustomer(null)} hitSlop={8}>
                  <AppText variant="label" color="primary">
                    {strings.sales.change}
                  </AppText>
                </Pressable>
              </View>
            </Card>
          ) : (
            <SaleCustomerPicker businessId={businessId} canBrowse={canViewCustomers} canAdd={canAddCustomers} onSelect={setCustomer} />
          )}
          {customerError ? (
            <AppText variant="caption" color="danger" style={styles.fieldError} testID="sale-customer-error">
              {customerError}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <LabeledInput label={strings.sales.dateLabel} value={draft.orderDate} onChangeText={t => setDraft(d => ({ ...d, orderDate: t }))} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" error={errors?.orderDate} testID="sale-date" />

      <View style={styles.section}>
        <AppText variant="heading" style={styles.title}>
          {strings.sales.productsSection}
        </AppText>
        {draft.lines.length === 0 ? (
          <AppText variant="caption" color="textMuted" testID="sale-no-lines">
            {strings.sales.noLines}
          </AppText>
        ) : null}
        {draft.lines.map(line => {
          const e = errors?.line[line.productId];
          return (
            <View key={line.productId} style={styles.line}>
              <Card testID={`sale-line-${line.productId}`}>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" numberOfLines={2}>
                      {line.name}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {line.priceHint !== null ? `${formatCurrency(line.priceHint)} / ${line.unit}` : line.unit}
                      {line.gstRate !== null ? ` · GST ${formatQuantity(line.gstRate)}%` : ''}
                    </AppText>
                  </View>
                  <Pressable testID={`sale-line-remove-${line.productId}`} accessibilityRole="button" accessibilityLabel={`${strings.sales.remove} ${line.name}`} onPress={() => removeLine(line.productId)} hitSlop={8}>
                    <AppText variant="label" color="danger">
                      {strings.sales.remove}
                    </AppText>
                  </Pressable>
                </View>
                <Spacer size="md" />
                <LabeledInput label={`${strings.sales.quantity} (${line.unit})`} value={line.quantity} onChangeText={t => setLine(line.productId, { quantity: t })} keyboardType="decimal-pad" error={e?.quantity} testID={`sale-line-quantity-${line.productId}`} />
                <LabeledInput label={strings.sales.itemDiscount} value={line.discount} onChangeText={t => setLine(line.productId, { discount: t })} keyboardType="decimal-pad" error={e?.discount} testID={`sale-line-discount-${line.productId}`} />
                {isAdmin ? <LabeledInput label={strings.sales.priceOverride} value={line.priceOverride} onChangeText={t => setLine(line.productId, { priceOverride: t })} keyboardType="decimal-pad" error={e?.priceOverride} testID={`sale-line-price-${line.productId}`} /> : null}
              </Card>
            </View>
          );
        })}
        {errors?.lines ? (
          <AppText variant="caption" color="danger" style={styles.fieldError} testID="sale-lines-error">
            {errors.lines}
          </AppText>
        ) : null}
        <Spacer size="md" />
        <SaleProductPicker businessId={businessId} browse={canViewProducts} addedIds={addedIds} onAdd={addProduct} />
      </View>

      {isAdmin || unregistered ? (
        <View style={[styles.row, styles.note]}>
          <AppText style={styles.flex}>{strings.sales.withoutGst}</AppText>
          <Switch testID="sale-without-gst" accessibilityLabel={strings.sales.withoutGst} value={!!draft.withoutGst} onValueChange={v => setDraft(d => ({ ...d, withoutGst: v }))} trackColor={{ true: colors.primaryLight, false: colors.border }} thumbColor={draft.withoutGst ? colors.primary : colors.surface} />
        </View>
      ) : null}
      <LabeledInput label={strings.sales.orderDiscount} value={draft.orderDiscount} onChangeText={t => setDraft(d => ({ ...d, orderDiscount: t }))} keyboardType="decimal-pad" error={errors?.orderDiscount} testID="sale-order-discount" />
      {editing ? (
        <AppText variant="caption" color="textMuted" style={styles.note} testID="sale-edit-note">
          {strings.sales.editDiscountNote}
          {isAdmin ? '' : ` ${strings.sales.memberReprice}`}
        </AppText>
      ) : null}
      <AppText variant="caption" color="textMuted" style={styles.note}>
        {strings.sales.serverCalc}
      </AppText>
      <PrimaryButton title={strings.sales.save} onPress={onSave} loading={submitting} testID="sale-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { marginBottom: spacing.xl },
  title: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { marginBottom: spacing.md },
  fieldError: { marginTop: spacing.xs },
  note: { marginBottom: spacing.md },
});
