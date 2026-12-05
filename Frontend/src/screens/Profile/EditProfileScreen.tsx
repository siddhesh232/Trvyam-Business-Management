import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { EmptyState } from '../../components/common/EmptyState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import type { ProfileStackParamList } from '../../navigation/types';
import { updateProfile } from '../../store/actions/authActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin, selectUser } from '../../store/selectors/authSelectors';
import { fieldErrorFor } from '../../utils/expenseForm';
import { profileToForm, toUpdateProfileRequest } from '../../utils/profileForm';
import { ProfileFormValues, profileSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<ProfileStackParamList, 'EditProfile'>;
const FIELDS = ['name', 'mobile', 'email', 'avatarUrl'] as const;

/** The Admin edits their own name, mobile, email and photo link. Members' profiles are managed by the Admin, so no one else gets this screen. */
export function EditProfileScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const user = useAppSelector(selectUser);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: user ? profileToForm(user) : { name: '', mobile: '', email: '', avatarUrl: '' },
  });

  if (!isAdmin || !user) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.profile.adminOnly} />
      </ScreenContainer>
    );
  }

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setFormError(null);
    const result = await dispatch(updateProfile(toUpdateProfileRequest(values)));
    setSubmitting(false);
    if (updateProfile.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    const error = 'payload' in result ? result.payload : undefined;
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
          <InlineMessage tone="error" message={formError} testID="profile-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}
      <FormTextInput control={control} name="name" label={strings.profile.name} autoCapitalize="words" />
      <FormTextInput control={control} name="mobile" label={strings.profile.mobile} keyboardType="phone-pad" />
      <FormTextInput control={control} name="email" label={strings.profile.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <FormTextInput control={control} name="avatarUrl" label={strings.profile.avatarUrl} keyboardType="url" autoCapitalize="none" autoCorrect={false} />
      <Spacer size="md" />
      <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="profile-save" />
    </ScreenContainer>
  );
}
