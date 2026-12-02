import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { StyleSheet } from 'react-native';
import { strings } from '../../constants/strings';
import type { MemberStackParamList } from '../../navigation/types';
import { setMemberPassword } from '../../store/actions/memberActions';
import { useAppDispatch } from '../../store/hooks';
import { spacing } from '../../theme/spacing';
import { fieldErrorFor } from '../../utils/expenseForm';
import { SetMemberPasswordFormValues, setMemberPasswordSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<MemberStackParamList, 'MemberPassword'>;

/** Admin sets a new password for a member (members cannot reset it themselves). The password is never stored in Redux. */
export function MemberPasswordScreen({ route, navigation }: Props) {
  const { userId, name } = route.params;
  const dispatch = useAppDispatch();
  const [submitting, setSubmitting] = useState(false);
  const [error, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { control, handleSubmit, setError } = useForm<SetMemberPasswordFormValues>({
    resolver: zodResolver(setMemberPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setFormError(null);
    const result = await dispatch(setMemberPassword({ id: userId, newPassword: values.newPassword }));
    setSubmitting(false);
    if (setMemberPassword.fulfilled.match(result)) {
      setDone(true);
      return;
    }
    const message = fieldErrorFor(result.payload?.fieldErrors, 'newPassword');
    if (message) {
      setError('newPassword', { message });
    } else {
      setFormError(result.payload?.message ?? strings.common.somethingWrong);
    }
  });

  if (done) {
    return (
      <ScreenContainer>
        <InlineMessage tone="success" message={strings.members.passwordDone} testID="password-done" />
        <Spacer size="lg" />
        <PrimaryButton title={strings.common.confirm} onPress={() => navigation.goBack()} testID="password-close" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll>
      <AppText variant="heading">{name ?? strings.members.setPasswordTitle}</AppText>
      <AppText color="textMuted" style={styles.help}>
        {strings.members.setPasswordHelp}
      </AppText>
      {error ? (
        <>
          <InlineMessage tone="error" message={error} testID="password-error" />
          <Spacer size="lg" />
        </>
      ) : null}
      <FormTextInput control={control} name="newPassword" label={strings.auth.newPassword} secure autoCapitalize="none" />
      <FormTextInput control={control} name="confirmPassword" label={strings.auth.confirmPassword} secure autoCapitalize="none" />
      <PrimaryButton title={strings.members.setPassword} onPress={onSubmit} loading={submitting} testID="password-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ help: { marginBottom: spacing.lg } });
