import React, { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Chip } from '../../components/inputs/Chip';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { saveExpense } from '../../store/actions/expenseActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectBusinessDetail } from '../../store/selectors/businessSelectors';
import { selectExpenseById } from '../../store/selectors/expenseSelectors';
import { spacing } from '../../theme/spacing';
import { emptyExpenseForm, expenseToForm, fieldErrorFor, toSaveExpenseRequest } from '../../utils/expenseForm';
import { ExpenseFormValues, expenseSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<BusinessStackParamList, 'ExpenseForm'>;
const FIELDS = ['expenseDate', 'name', 'quantity', 'unitPrice', 'inputGstAmount'] as const;

/** Add or edit an expense. Totals are computed by the server; this form only collects what the person typed. */
export function ExpenseFormScreen({ route, navigation }: Props) {
  const { businessId, expenseId } = route.params;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(s => s.auth.user?.role === 'Admin');
  const existing = useAppSelector(selectExpenseById(businessId, expenseId ?? -1));
  const detail = useAppSelector(selectBusinessDetail(businessId));
  const [eligible, setEligible] = useState(existing?.isInputGstEligible ?? false);
  const [purchasedBy, setPurchasedBy] = useState<number | null>(existing?.purchasedByUserId ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: existing ? expenseToForm(existing) : emptyExpenseForm(),
  });

  if (expenseId !== undefined && !existing) {
    return <ErrorState message={strings.expenses.notFound} />;
  }

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setFormError(null);
    const body = toSaveExpenseRequest(values, { isInputGstEligible: eligible, purchasedByUserId: isAdmin ? purchasedBy : null });
    const result = await dispatch(saveExpense({ businessId, id: expenseId, body }));
    setSubmitting(false);
    if (saveExpense.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    const error = result.payload;
    let placed = false;
    FIELDS.forEach(field => {
      const message = fieldErrorFor(error?.fieldErrors, field);
      if (message) {
        setError(field, { message });
        placed = true;
      }
    });
    if (!placed) {
      setFormError(error?.message ?? strings.common.somethingWrong);
    }
  });

  return (
    <ScreenContainer scroll>
      {formError ? (
        <>
          <InlineMessage tone="error" message={formError} testID="expense-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}
      <FormTextInput control={control} name="name" label={strings.expenses.name} autoCapitalize="sentences" returnKeyType="next" />
      <FormTextInput control={control} name="expenseDate" label={strings.expenses.date} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" />
      <FormTextInput control={control} name="quantity" label={strings.expenses.quantity} keyboardType="decimal-pad" />
      <FormTextInput control={control} name="unitPrice" label={strings.expenses.unitPrice} keyboardType="decimal-pad" />
      <FormTextInput control={control} name="inputGstAmount" label={strings.expenses.gstAmount} keyboardType="decimal-pad" />

      <View style={styles.switchRow}>
        <AppText style={styles.flex}>{strings.expenses.gstEligible}</AppText>
        <Switch testID="gst-eligible" value={eligible} onValueChange={setEligible} trackColor={{ true: colors.primaryLight, false: colors.border }} thumbColor={eligible ? colors.primary : colors.surface} />
      </View>

      {isAdmin && detail ? (
        <View testID="purchased-by">
          <AppText variant="label" color="textMuted" style={styles.label}>
            {strings.expenses.purchasedBy}
          </AppText>
          <View style={styles.chips}>
            {detail.members.map(m => (
              <Chip key={m.userId} label={m.name} selected={purchasedBy === m.userId} onPress={() => setPurchasedBy(m.userId)} testID={`purchaser-${m.userId}`} />
            ))}
          </View>
        </View>
      ) : null}

      <Spacer size="xl" />
      <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="expense-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  label: { marginBottom: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
