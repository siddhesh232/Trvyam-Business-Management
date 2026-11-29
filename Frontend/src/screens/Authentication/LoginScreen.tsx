import React from 'react';
import { StyleSheet, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { LinkButton } from '../../components/buttons/LinkButton';
import { AppText } from '../../components/common/AppText';
import { BrandLogo } from '../../components/common/BrandLogo';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { dimensions } from '../../constants/dimensions';
import { strings } from '../../constants/strings';
import type { AuthStackParamList } from '../../navigation/types';
import { login } from '../../store/actions/authActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectAuthError, selectSessionExpired, selectSigningIn } from '../../store/selectors/authSelectors';
import { spacing } from '../../theme/spacing';
import { LoginFormValues, loginSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const signingIn = useAppSelector(selectSigningIn);
  const error = useAppSelector(selectAuthError);
  const sessionExpired = useAppSelector(selectSessionExpired);
  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = handleSubmit(values => {
    dispatch(login(values));
  });

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <BrandLogo variant="full" width={dimensions.logoAuth} />
        <Spacer size="lg" />
        <AppText variant="display" align="center">
          {strings.auth.loginTitle}
        </AppText>
        <AppText color="textMuted" align="center">
          {strings.auth.loginSubtitle}
        </AppText>
      </View>

      {sessionExpired ? <InlineMessage tone="warning" message={strings.auth.sessionExpired} testID="session-expired" /> : null}
      {error ? <InlineMessage tone="error" message={error.status === 401 ? 'Invalid username or password.' : error.message} testID="login-error" /> : null}
      {sessionExpired || error ? <Spacer size="lg" /> : null}

      <FormTextInput control={control} name="username" label={strings.auth.username} autoCapitalize="none" autoCorrect={false} textContentType="username" returnKeyType="next" />
      <FormTextInput control={control} name="password" label={strings.auth.password} secure autoCapitalize="none" textContentType="password" returnKeyType="go" onSubmitEditing={() => onSubmit()} />

      <PrimaryButton title={strings.auth.signIn} onPress={onSubmit} loading={signingIn} testID="login-submit" />
      <Spacer size="sm" />
      <LinkButton title={strings.auth.forgotPassword} onPress={() => navigation.navigate('ForgotPassword')} testID="forgot-link" />
      <Spacer size="lg" />
      <AppText variant="caption" color="textMuted" align="center">
        {strings.auth.membersNote}
      </AppText>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ header: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xl, gap: spacing.xs } });
