import React, { useEffect, useState } from 'react';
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
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { Chip } from '../../components/inputs/Chip';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { MemberStackParamList } from '../../navigation/types';
import { fetchBusinesses } from '../../store/actions/businessActions';
import { createMember, deleteMember, updateMember } from '../../store/actions/memberActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectBusinesses } from '../../store/selectors/businessSelectors';
import { selectMemberById } from '../../store/selectors/memberSelectors';
import { spacing } from '../../theme/spacing';
import { fieldErrorFor } from '../../utils/expenseForm';
import { emptyMemberForm, memberToForm, toCreateMemberRequest, toggleId, toUpdateMemberRequest } from '../../utils/memberForm';
import { MemberFormValues, memberSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<MemberStackParamList, 'MemberForm'>;
const FIELDS = ['name', 'username', 'mobile', 'email', 'password'] as const;

/** Create (role, username, password) or edit (profile, active flag, businesses) a member. Admin only. */
export function MemberFormScreen({ route, navigation }: Props) {
  const { userId } = route.params;
  const isEdit = userId !== undefined;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const existing = useAppSelector(selectMemberById(userId ?? -1));
  const businesses = useAppSelector(selectBusinesses);
  const [role, setRole] = useState<'Member' | 'Employee'>(existing?.role === 'Employee' ? 'Employee' : 'Member');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [businessIds, setBusinessIds] = useState<number[]>(existing?.businessIds ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { control, handleSubmit, setError } = useForm<MemberFormValues>({
    resolver: zodResolver(memberSchema(isEdit ? 'edit' : 'create')),
    defaultValues: existing ? memberToForm(existing) : emptyMemberForm(),
  });

  useEffect(() => {
    if (isAdmin) {
      dispatch(fetchBusinesses({ pageSize: 100 }));
    }
  }, [dispatch, isAdmin]);

  if (isEdit && !existing) {
    return <ErrorState message={strings.members.notFound} />;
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
    const result = existing
      ? await dispatch(updateMember({ id: existing.id, body: toUpdateMemberRequest(existing, values, { isActive, businessIds }) }))
      : await dispatch(createMember(toCreateMemberRequest(values, { role, businessIds })));
    setSubmitting(false);
    if (result.meta.requestStatus === 'fulfilled') {
      navigation.goBack();
    } else {
      fail((result as { payload?: { fieldErrors?: Record<string, string[]> | null; message: string } }).payload);
    }
  });

  const onDelete = async () => {
    if (!existing) {
      return;
    }
    setSubmitting(true);
    const result = await dispatch(deleteMember(existing.id));
    setSubmitting(false);
    setConfirmDelete(false);
    if (deleteMember.fulfilled.match(result)) {
      navigation.goBack();
    } else {
      setFormError(result.payload?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      <RequireAdmin fallback={<ErrorState message={strings.members.adminOnly} />}>
        {formError ? (
          <>
            <InlineMessage tone="error" message={formError} testID="member-form-error" />
            <Spacer size="lg" />
          </>
        ) : null}

        {!isEdit ? (
          <View style={styles.block}>
            <AppText variant="label" color="textMuted" style={styles.label}>
              {strings.members.role}
            </AppText>
            <View style={styles.chips}>
              {(['Member', 'Employee'] as const).map(r => (
                <Chip key={r} label={r} selected={role === r} onPress={() => setRole(r)} testID={`role-${r}`} />
              ))}
            </View>
            <AppText variant="caption" color="textMuted" style={styles.hint}>
              {strings.members.roleHint}
            </AppText>
          </View>
        ) : null}

        <FormTextInput control={control} name="name" label={strings.members.name} autoCapitalize="words" />
        {!isEdit ? <FormTextInput control={control} name="username" label={strings.members.username} autoCapitalize="none" autoCorrect={false} /> : null}
        <FormTextInput control={control} name="mobile" label={strings.members.mobile} keyboardType="phone-pad" />
        <FormTextInput control={control} name="email" label={strings.members.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        {!isEdit ? <FormTextInput control={control} name="password" label={strings.members.password} secure autoCapitalize="none" /> : null}

        {isEdit ? (
          <View style={styles.switchRow}>
            <AppText style={styles.flex}>{strings.members.active}</AppText>
            <Switch testID="member-active" value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primaryLight, false: colors.border }} thumbColor={isActive ? colors.primary : colors.surface} />
          </View>
        ) : null}

        <View style={styles.block}>
          <AppText variant="label" color="textMuted" style={styles.label}>
            {strings.members.businesses}
          </AppText>
          {businesses.length === 0 ? (
            <AppText color="textMuted">{strings.members.noBusinesses}</AppText>
          ) : (
            <View style={styles.chips}>
              {businesses.map(b => (
                <Chip key={b.id} label={b.name} selected={businessIds.includes(b.id)} onPress={() => setBusinessIds(ids => toggleId(ids, b.id))} testID={`business-${b.id}`} />
              ))}
            </View>
          )}
        </View>

        <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="member-save" />
        {existing ? (
          <>
            <Spacer size="sm" />
            <PrimaryButton title={strings.members.setPassword} variant="secondary" onPress={() => navigation.navigate('MemberPassword', { userId: existing.id, name: existing.name })} testID="member-set-password" />
            <Spacer size="sm" />
            <PrimaryButton title={strings.members.delete} variant="ghost" onPress={() => setConfirmDelete(true)} testID="member-delete" />
          </>
        ) : null}
        <ConfirmDialog visible={confirmDelete} title={strings.members.deleteTitle} message={strings.members.deleteBody} confirmLabel={strings.members.delete} destructive loading={submitting} onConfirm={onDelete} onCancel={() => setConfirmDelete(false)} />
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.xs },
  hint: { marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
});
