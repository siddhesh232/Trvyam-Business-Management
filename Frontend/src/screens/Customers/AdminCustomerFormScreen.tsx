import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { updateAnyCustomer } from '../../store/actions/customerActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectAnyCustomerById } from '../../store/selectors/customerSelectors';
import { spacing } from '../../theme/spacing';
import { customerToForm, toUpdateCustomerRequest } from '../../utils/customerForm';
import { fieldErrorFor } from '../../utils/expenseForm';
import { formatMobile } from '../../utils/formatters';
import { CustomerFormValues, customerSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<BusinessStackParamList, 'AdminCustomerForm'>;
const FIELDS = ['name', 'address', 'gstin', 'stateCode', 'dateOfBirth'] as const;

/** Admin edit of any customer's details. The mobile number is the identity and stays fixed. */
export function AdminCustomerFormScreen({ route, navigation }: Props) {
  const dispatch = useAppDispatch();
  const existing = useAppSelector(selectAnyCustomerById(route.params.customerId));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema('edit')),
    defaultValues: existing ? customerToForm(existing) : undefined,
  });

  const onSubmit = handleSubmit(async values => {
    if (!existing) {
      return;
    }
    setSubmitting(true);
    setFormError(null);
    const result = await dispatch(updateAnyCustomer({ id: existing.id, body: toUpdateCustomerRequest(values) }));
    setSubmitting(false);
    if (updateAnyCustomer.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    let placed = false;
    FIELDS.forEach(field => {
      const message = fieldErrorFor(result.payload?.fieldErrors, field);
      if (message) {
        setError(field, { message });
        placed = true;
      }
    });
    if (!placed) {
      setFormError(result.payload?.message ?? strings.common.somethingWrong);
    }
  });

  return (
    <ScreenContainer scroll>
      <RequireAdmin fallback={<ErrorState message={strings.customers.adminOnly} />}>
        {!existing ? (
          <ErrorState message={strings.customers.notFound} />
        ) : (
          <>
            {formError ? (
              <>
                <InlineMessage tone="error" message={formError} testID="customer-form-error" />
                <Spacer size="lg" />
              </>
            ) : null}
            <AppText style={styles.fixedMobile} testID="customer-mobile">
              {formatMobile(existing.mobile)}
            </AppText>
            <FormTextInput control={control} name="name" label={strings.customers.name} autoCapitalize="words" />
            <FormTextInput control={control} name="address" label={strings.customers.address} multiline />
            <FormTextInput control={control} name="gstin" label={strings.customers.gstin} autoCapitalize="characters" autoCorrect={false} />
            <FormTextInput control={control} name="stateCode" label={strings.customers.stateCode} keyboardType="number-pad" />
            <FormTextInput control={control} name="dateOfBirth" label={strings.customers.dateOfBirth} keyboardType="numbers-and-punctuation" placeholder="DD-MM-YYYY" maxLength={10} />
            <AppText variant="caption" color="textMuted" style={styles.hint}>
              {strings.customers.sharedHint}
            </AppText>
            <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="customer-save" />
          </>
        )}
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  fixedMobile: { marginBottom: spacing.lg },
  hint: { marginBottom: spacing.lg },
});
