import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import type { AuthStackParamList } from '../../navigation/types';
import { resetPassword } from '../../store/actions/authActions';
import { useAppDispatch } from '../../store/hooks';
import { ResetPasswordFormValues, resetPasswordSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'ResetPassword'>;

export function AdminResetPasswordScreen({ navigation, route }: Props) {
  const dispatch = useAppDispatch();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { control, handleSubmit } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { identifier: route.params?.identifier ?? '', temporaryPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setError(null);
    try {
      await dispatch(resetPassword(values)).unwrap();
      setDone(true);
      setTimeout(() => navigation.navigate('Login'), 1200);
    } catch (e) {
      setError((e as { message?: string }).message ?? strings.common.somethingWrong);
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <ScreenContainer scroll edges={['left', 'right']}>
      {done ? <InlineMessage tone="success" message={strings.auth.resetDone} testID="reset-done" /> : null}
      {error ? <InlineMessage tone="error" message={error} testID="reset-error" /> : null}
      {done || error ? <Spacer size="lg" /> : null}
      <FormTextInput control={control} name="identifier" label={strings.auth.identifier} autoCapitalize="none" autoCorrect={false} />
      <FormTextInput control={control} name="temporaryPassword" label={strings.auth.temporaryPassword} autoCapitalize="none" autoCorrect={false} />
      <FormTextInput control={control} name="newPassword" label={strings.auth.newPassword} secure autoCapitalize="none" />
      <FormTextInput control={control} name="confirmPassword" label={strings.auth.confirmPassword} secure autoCapitalize="none" />
      <PrimaryButton title={strings.auth.resetPassword} onPress={onSubmit} loading={submitting} disabled={done} testID="reset-submit" />
    </ScreenContainer>
  );
}
