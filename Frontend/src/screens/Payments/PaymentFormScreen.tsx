import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Chip } from '../../components/inputs/Chip';
import { LabeledInput } from '../../components/inputs/LabeledInput';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { recordPayment, updatePayment } from '../../store/actions/paymentActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectPaymentEntry } from '../../store/selectors/paymentSelectors';
import { spacing } from '../../theme/spacing';
import { PAYMENT_MODES } from '../../types/api';
import { fieldErrorFor } from '../../utils/expenseForm';
import { draftFromPayment, emptyPaymentDraft, MODE_LABELS, PaymentDraft, PaymentFormErrors, toSavePaymentRequest, validatePayment } from '../../utils/paymentForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'PaymentForm'>;
const SERVER_FIELDS = ['paymentDate', 'amount', 'transactionReference', 'notes'] as const;

/** Record or edit a payment. Whether the amount fits what is due is the server's call; its message (with the maximum) is shown. */
export function PaymentFormScreen({ route, navigation }: Props) {
  const { businessId, saleId, paymentId } = route.params;
  const editing = paymentId !== undefined;
  const dispatch = useAppDispatch();
  const history = useAppSelector(selectPaymentEntry(businessId, saleId))?.history ?? null;
  const existing = editing ? history?.payments.find(p => p.id === paymentId) : undefined;
  const [draft, setDraft] = useState<PaymentDraft>(() => (existing ? draftFromPayment(existing) : emptyPaymentDraft(history?.outstanding)));
  const [errors, setErrors] = useState<PaymentFormErrors | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (editing && !existing) {
    return <ErrorState message={strings.payments.notFound} />;
  }
  if (existing && !existing.canEdit) {
    return (
      <ScreenContainer>
        <InlineMessage tone="info" message={strings.payments.cannotChange} testID="payment-cannot-change" />
      </ScreenContainer>
    );
  }

  const set = (patch: Partial<PaymentDraft>) => setDraft(d => ({ ...d, ...patch }));

  const onSave = async () => {
    setFormError(null);
    const found = validatePayment(draft);
    setErrors(found);
    if (found) {
      return;
    }
    setSubmitting(true);
    const body = toSavePaymentRequest(draft);
    const result = editing ? await dispatch(updatePayment({ businessId, saleId, id: paymentId, body })) : await dispatch(recordPayment({ businessId, saleId, body }));
    setSubmitting(false);
    if (recordPayment.fulfilled.match(result) || updatePayment.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    const error = 'payload' in result ? result.payload : undefined;
    const placed: PaymentFormErrors = {};
    SERVER_FIELDS.forEach(field => {
      const message = fieldErrorFor(error?.fieldErrors, field);
      if (message) {
        placed[field] = message;
      }
    });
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
          <InlineMessage tone="error" message={formError} testID="payment-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}
      <LabeledInput label={strings.payments.amount} value={draft.amount} onChangeText={t => set({ amount: t })} keyboardType="decimal-pad" error={errors?.amount} testID="payment-amount" />
      <LabeledInput label={strings.payments.date} value={draft.paymentDate} onChangeText={t => set({ paymentDate: t })} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" error={errors?.paymentDate} testID="payment-date" />
      <AppText variant="label" color="textMuted" style={styles.label}>
        {strings.payments.mode}
      </AppText>
      <View style={styles.chips} testID="payment-modes">
        {PAYMENT_MODES.map(m => (
          <Chip key={m} label={MODE_LABELS[m]} selected={draft.paymentMode === m} onPress={() => set({ paymentMode: m })} testID={`payment-mode-${m}`} />
        ))}
      </View>
      <Spacer size="lg" />
      <LabeledInput label={strings.payments.reference} value={draft.transactionReference} onChangeText={t => set({ transactionReference: t })} autoCapitalize="none" error={errors?.transactionReference} testID="payment-reference" />
      <LabeledInput label={strings.payments.notes} value={draft.notes} onChangeText={t => set({ notes: t })} multiline error={errors?.notes} testID="payment-notes" />
      <Spacer size="md" />
      <PrimaryButton title={strings.payments.save} onPress={onSave} loading={submitting} testID="payment-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
