import React, { useEffect, useState } from 'react';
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
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchPermissions } from '../../store/actions/businessActions';
import { resolveCustomer, updateCustomer } from '../../store/actions/customerActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectCustomerById } from '../../store/selectors/customerSelectors';
import { spacing } from '../../theme/spacing';
import { customerToForm, emptyCustomerForm, toResolveRequest, toUpdateCustomerRequest } from '../../utils/customerForm';
import { fieldErrorFor } from '../../utils/expenseForm';
import { formatMobile } from '../../utils/formatters';
import { CustomerFormValues, customerSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<BusinessStackParamList, 'CustomerForm'>;
const FIELDS = ['mobile', 'name', 'address', 'gstin', 'stateCode', 'dateOfBirth'] as const;

/**
 * Add: find-or-create by mobile and tag this business (never a duplicate). Edit: name, address, GSTIN, state of a
 * shared record. The mobile number is the identity and cannot be changed here.
 */
export function CustomerFormScreen({ route, navigation }: Props) {
  const { businessId, customerId } = route.params;
  const isEdit = customerId !== undefined;
  const dispatch = useAppDispatch();
  const allowed = useAppSelector(selectCan(businessId, isEdit ? 'EditCustomers' : 'AddCustomers'));
  const existing = useAppSelector(selectCustomerById(businessId, customerId ?? -1));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);

  const { control, handleSubmit, setError } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema(isEdit ? 'edit' : 'add')),
    defaultValues: existing ? customerToForm(existing) : emptyCustomerForm(),
  });

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  if (!allowed) {
    return <ErrorState message={strings.customers.noAccess} />;
  }
  if (isEdit && !existing) {
    return <ErrorState message={strings.customers.notFound} />;
  }

  const fail = (error: { fieldErrors?: Record<string, string[]> | null; message: string } | undefined) => {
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
  };

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setFormError(null);
    if (existing) {
      const result = await dispatch(updateCustomer({ businessId, id: existing.id, body: toUpdateCustomerRequest(values) }));
      setSubmitting(false);
      if (updateCustomer.fulfilled.match(result)) {
        navigation.goBack();
      } else {
        fail(result.payload);
      }
      return;
    }
    const result = await dispatch(resolveCustomer({ businessId, body: toResolveRequest(values) }));
    setSubmitting(false);
    if (resolveCustomer.fulfilled.match(result)) {
      setOutcome(result.payload.created ? strings.customers.created : result.payload.newlyLinked ? strings.customers.linked : strings.customers.alreadyHere);
    } else {
      fail(result.payload);
    }
  });

  if (outcome) {
    return (
      <ScreenContainer>
        <InlineMessage tone="success" message={outcome} testID="customer-outcome" />
        <Spacer size="lg" />
        <PrimaryButton title={strings.common.done} onPress={() => navigation.goBack()} testID="customer-done" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll>
      {formError ? (
        <>
          <InlineMessage tone="error" message={formError} testID="customer-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}

      {existing ? (
        <AppText style={styles.fixedMobile} testID="customer-mobile">
          {formatMobile(existing.mobile)}
        </AppText>
      ) : (
        <FormTextInput control={control} name="mobile" label={strings.customers.mobile} keyboardType="phone-pad" />
      )}
      <FormTextInput control={control} name="name" label={isEdit ? strings.customers.name : strings.customers.nameOptional} autoCapitalize="words" />
      <FormTextInput control={control} name="address" label={strings.customers.address} multiline />
      <FormTextInput control={control} name="gstin" label={strings.customers.gstin} autoCapitalize="characters" autoCorrect={false} />
      <FormTextInput control={control} name="stateCode" label={strings.customers.stateCode} keyboardType="number-pad" />
      <FormTextInput control={control} name="dateOfBirth" label={strings.customers.dateOfBirth} keyboardType="numbers-and-punctuation" placeholder="DD-MM-YYYY" maxLength={10} />
      <AppText variant="caption" color="textMuted" style={styles.hint}>
        {isEdit ? strings.customers.sharedHint : strings.customers.existingHint}
      </AppText>
      <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="customer-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  fixedMobile: { marginBottom: spacing.lg },
  hint: { marginBottom: spacing.lg },
});
