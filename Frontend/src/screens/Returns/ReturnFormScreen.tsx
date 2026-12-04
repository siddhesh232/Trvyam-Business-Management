import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { LabeledInput } from '../../components/inputs/LabeledInput';
import { Loader } from '../../components/loaders/Loader';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { createReturn } from '../../store/actions/returnActions';
import { fetchSale } from '../../store/actions/salesActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectSaleDetail } from '../../store/selectors/saleSelectors';
import { fieldErrorFor } from '../../utils/expenseForm';
import { formatQuantity } from '../../utils/formatters';
import { emptyReturnDraft, ReturnDraft, ReturnFormErrors, toCreateReturnRequest, validateReturn } from '../../utils/returnForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'ReturnForm'>;

/** Record a return (Admin). The lines come from the saved sale; what is left to return and every amount is the server's call. */
export function ReturnFormScreen({ route, navigation }: Props) {
  const { businessId, saleId } = route.params;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const entry = useAppSelector(selectSaleDetail(businessId, saleId));
  const [draft, setDraft] = useState<ReturnDraft>(emptyReturnDraft);
  const [errors, setErrors] = useState<ReturnFormErrors | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const order = entry?.order;

  useEffect(() => {
    if (isAdmin && !order) {
      dispatch(fetchSale({ businessId, id: saleId }));
    }
  }, [dispatch, businessId, saleId, isAdmin, order]);

  if (!isAdmin) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.returns.adminOnly} />
      </ScreenContainer>
    );
  }
  if (!order) {
    return <ScreenContainer>{entry?.status === 'failed' ? <ErrorState message={entry.error?.message ?? strings.returns.saleMissing} onRetry={() => dispatch(fetchSale({ businessId, id: saleId }))} /> : <Loader />}</ScreenContainer>;
  }

  const onSave = async () => {
    setFormError(null);
    const found = validateReturn(draft, order.items);
    setErrors(found);
    if (found) {
      return;
    }
    setSubmitting(true);
    const result = await dispatch(createReturn({ businessId, saleId, body: toCreateReturnRequest(draft, order.items) }));
    setSubmitting(false);
    if (createReturn.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    const error = 'payload' in result ? result.payload : undefined;
    const placed: ReturnFormErrors = {};
    const date = fieldErrorFor(error?.fieldErrors, 'returnDate');
    const reason = fieldErrorFor(error?.fieldErrors, 'reason');
    const items = fieldErrorFor(error?.fieldErrors, 'items');
    if (date) {
      placed.returnDate = date;
    }
    if (reason) {
      placed.reason = reason;
    }
    if (items) {
      placed.items = items;
    }
    if (Object.keys(placed).length > 0) {
      setErrors(placed);
    } else {
      setFormError(error?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      {formError ? (
        <>
          <InlineMessage tone="error" message={formError} testID="return-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}
      <InlineMessage tone="info" message={strings.returns.note} />
      <Spacer size="lg" />
      <LabeledInput label={strings.returns.date} value={draft.returnDate} onChangeText={t => setDraft(d => ({ ...d, returnDate: t }))} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" error={errors?.returnDate} testID="return-date" />
      <AppText variant="label" color="textMuted">
        {strings.returns.items}
      </AppText>
      <AppText variant="caption" color="textMuted" style={styles.hint}>
        {strings.returns.quantityHint}
      </AppText>
      {errors?.items ? <InlineMessage tone="error" message={errors.items} testID="return-items-error" /> : null}
      {order.items.map(item => (
        <LabeledInput
          key={item.id}
          label={`${item.productName} (${strings.returns.sold} ${formatQuantity(item.quantity)} ${item.unit})`}
          value={draft.quantities[item.id] ?? ''}
          onChangeText={t => setDraft(d => ({ ...d, quantities: { ...d.quantities, [item.id]: t } }))}
          keyboardType="decimal-pad"
          error={errors?.lines?.[item.id]}
          testID={`return-qty-${item.id}`}
        />
      ))}
      <LabeledInput label={strings.returns.reason} value={draft.reason} onChangeText={t => setDraft(d => ({ ...d, reason: t }))} multiline error={errors?.reason} testID="return-reason" />
      <Spacer size="md" />
      <PrimaryButton title={strings.returns.save} onPress={onSave} loading={submitting} testID="return-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: 8 },
});
