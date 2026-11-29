import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import { changePassword } from '../../store/actions/authActions';
import { useAppDispatch } from '../../store/hooks';
import { ChangePasswordFormValues, changePasswordSchema } from '../../utils/validation';

/** Admin only (members have no self-service password option). On success the server ends all sessions, so the app signs out. */
export function ChangePasswordScreen() {
  const dispatch = useAppDispatch();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setError(null);
    try {
      await dispatch(changePassword(values)).unwrap();
    } catch (e) {
      setError((e as { message?: string }).message ?? strings.common.somethingWrong);
      setSubmitting(false);
    }
  });

  return (
    <ScreenContainer scroll edges={['left', 'right']}>
      <InlineMessage tone="info" message={strings.profile.changeDone} />
      <Spacer size="lg" />
      {error ? <InlineMessage tone="error" message={error} testID="change-error" /> : null}
      {error ? <Spacer size="lg" /> : null}
      <FormTextInput control={control} name="currentPassword" label={strings.profile.currentPassword} secure autoCapitalize="none" />
      <FormTextInput control={control} name="newPassword" label={strings.auth.newPassword} secure autoCapitalize="none" />
      <FormTextInput control={control} name="confirmPassword" label={strings.auth.confirmPassword} secure autoCapitalize="none" />
      <PrimaryButton title={strings.profile.changePassword} onPress={onSubmit} loading={submitting} testID="change-submit" />
    </ScreenContainer>
  );
}
