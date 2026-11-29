import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { LinkButton } from '../../components/buttons/LinkButton';
import { AppText } from '../../components/common/AppText';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import type { AuthStackParamList } from '../../navigation/types';
import { forgotPassword } from '../../store/actions/authActions';
import { useAppDispatch } from '../../store/hooks';
import { ForgotPasswordFormValues, forgotPasswordSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function AdminForgotPasswordScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setError(null);
    try {
      await dispatch(forgotPassword(values.identifier)).unwrap();
      setSentTo(values.identifier.trim());
    } catch (e) {
      setError((e as { message?: string }).message ?? strings.common.somethingWrong);
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <ScreenContainer scroll edges={['left', 'right']}>
      <AppText color="textMuted">{strings.auth.forgotHelp}</AppText>
      <Spacer size="lg" />
      {sentTo ? <InlineMessage tone="success" message={strings.auth.forgotSent} testID="forgot-sent" /> : null}
      {error ? <InlineMessage tone="error" message={error} testID="forgot-error" /> : null}
      {sentTo || error ? <Spacer size="lg" /> : null}
      <FormTextInput control={control} name="identifier" label={strings.auth.identifier} autoCapitalize="none" autoCorrect={false} />
      <PrimaryButton title={strings.auth.sendTemporary} onPress={onSubmit} loading={submitting} testID="forgot-submit" />
      <Spacer size="sm" />
      <LinkButton title={strings.auth.haveTemporary} onPress={() => navigation.navigate('ResetPassword', { identifier: sentTo ?? undefined })} testID="have-temporary-link" />
    </ScreenContainer>
  );
}
