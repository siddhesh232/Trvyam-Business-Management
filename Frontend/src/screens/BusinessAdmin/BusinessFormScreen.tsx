import React, { useCallback, useEffect, useState } from 'react';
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
import { TeamPicker } from '../../components/feature-specific/TeamPicker';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { ImagePickerField, PickedImage } from '../../components/inputs/ImagePickerField';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { createBusiness, deleteBusiness, updateBusiness } from '../../store/actions/businessAdminActions';
import { fetchBusinessDetail } from '../../store/actions/businessActions';
import { fetchMembers } from '../../store/actions/memberActions';
import { businessImageService } from '../../services/businessImageService';
import type { BusinessDetail, BusinessImageKind } from '../../types/api';
import { toApiError } from '../../utils/apiClient';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectBusinessDetail } from '../../store/selectors/businessSelectors';
import { selectMembers } from '../../store/selectors/memberSelectors';
import { spacing } from '../../theme/spacing';
import { businessToForm, emptyBusinessForm, toCreateBusinessRequest, toUpdateBusinessRequest } from '../../utils/businessForm';
import { fieldErrorFor } from '../../utils/expenseForm';
import { toggleId } from '../../utils/memberForm';
import { BusinessFormValues, businessSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<BusinessStackParamList, 'BusinessForm'>;
const FIELDS = ['name', 'category', 'description', 'gstNumber', 'stateCode', 'addressLine', 'phone', 'email'] as const;

/** Create a business (with its first team) or edit one. Admin only. */
export function BusinessFormScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const isEdit = businessId !== undefined;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const loaded = useAppSelector(selectBusinessDetail(businessId ?? -1));
  // A new business whose image upload failed is already saved: the next Save must update it, not create another.
  const [created, setCreated] = useState<BusinessDetail | null>(null);
  const existing = loaded ?? created ?? undefined;
  const people = useAppSelector(selectMembers).filter(m => m.isActive && m.role !== 'Admin');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [memberIds, setMemberIds] = useState<number[]>([]);
  const [employeeIds, setEmployeeIds] = useState<number[]>([]);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [logo, setLogo] = useState<PickedImage>(null);
  const [signature, setSignature] = useState<PickedImage>(null);
  const loadLogo = useCallback(() => (existing?.hasLogo ? businessImageService.load(existing.id, 'logo') : Promise.resolve(null)), [existing?.id, existing?.hasLogo]);
  const loadSignature = useCallback(() => (existing?.hasSignature ? businessImageService.load(existing.id, 'signature') : Promise.resolve(null)), [existing?.id, existing?.hasSignature]);

  const { control, handleSubmit, setError } = useForm<BusinessFormValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: existing ? businessToForm(existing) : emptyBusinessForm(),
  });

  useEffect(() => {
    if (isAdmin && !isEdit) {
      dispatch(fetchMembers({ pageSize: 100 }));
    }
  }, [dispatch, isAdmin, isEdit]);

  if (isEdit && !existing) {
    return <ErrorState message={strings.businessAdmin.notFound} />;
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
    const teamMessage = fieldErrorFor(error?.fieldErrors, 'memberIds');
    if (teamMessage) {
      setTeamError(teamMessage);
      placed = true;
    }
    if (!placed) {
      setFormError(error?.message ?? strings.common.somethingWrong);
    }
  };

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    setTeamError(null);
    if (!existing && memberIds.length === 0) {
      setTeamError(strings.businessAdmin.needMember);
      return;
    }
    setSubmitting(true);
    const result = existing
      ? await dispatch(updateBusiness({ id: existing.id, body: toUpdateBusinessRequest(existing, values, isActive) }))
      : await dispatch(createBusiness(toCreateBusinessRequest(values, { memberIds, employeeIds })));
    setSubmitting(false);
    if (result.meta.requestStatus === 'fulfilled') {
      const saved = (result as { payload?: { id?: number } }).payload;
      const businessIdSaved = existing?.id ?? saved?.id;
      const failure = businessIdSaved !== undefined ? await uploadImages(businessIdSaved) : null;
      if (failure) {
        if (!existing && saved) {
          setCreated(saved as BusinessDetail);
        }
        setFormError(strings.businessAdmin.imageUploadFailed(failure));
        return;
      }
      if (businessIdSaved !== undefined && (logo || signature)) {
        dispatch(fetchBusinessDetail(businessIdSaved));   // refresh hasLogo / hasSignature
      }
      navigation.goBack();
    } else {
      fail((result as { payload?: { fieldErrors?: Record<string, string[]> | null; message: string } }).payload);
    }
  });

  /** Sends the chosen / removed logo and signature. Returns what went wrong, or null. */
  const uploadImages = async (id: number): Promise<string | null> => {
    const jobs: [BusinessImageKind, PickedImage][] = [['logo', logo], ['signature', signature]];
    let failure: string | null = null;
    for (const [kind, picked] of jobs) {
      if (!picked) {
        continue;
      }
      try {
        if (picked.kind === 'new') {
          await businessImageService.upload(id, kind, picked.contentType, picked.base64);
        } else {
          await businessImageService.remove(id, kind);
        }
      } catch (error) {
        const { message, status } = toApiError(error);
        failure = `${kind}: ${message}${status ? ` (error ${status})` : ''}`;
      }
    }
    return failure;
  };

  const onDelete = async () => {
    if (!existing) {
      return;
    }
    setSubmitting(true);
    const result = await dispatch(deleteBusiness(existing.id));
    setSubmitting(false);
    setConfirmDelete(false);
    if (deleteBusiness.fulfilled.match(result)) {
      navigation.popToTop();
    } else {
      setFormError(result.payload?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      <RequireAdmin fallback={<ErrorState message={strings.members.adminOnly} />}>
        {formError ? (
          <>
            <InlineMessage tone="error" message={formError} testID="business-form-error" />
            <Spacer size="lg" />
          </>
        ) : null}
        <FormTextInput control={control} name="name" label={strings.businessAdmin.name} autoCapitalize="words" />
        <FormTextInput control={control} name="category" label={strings.businessAdmin.category} autoCapitalize="sentences" />
        <FormTextInput control={control} name="description" label={strings.businessAdmin.description} multiline autoCapitalize="sentences" />
        <FormTextInput control={control} name="gstNumber" label={strings.businessAdmin.gstin} autoCapitalize="characters" autoCorrect={false} />
        <FormTextInput control={control} name="stateCode" label={strings.businessAdmin.stateCode} keyboardType="number-pad" />
        <FormTextInput control={control} name="addressLine" label={strings.businessAdmin.address} multiline autoCapitalize="sentences" />
        <FormTextInput control={control} name="phone" label={strings.businessAdmin.phone} keyboardType="phone-pad" />
        <FormTextInput control={control} name="email" label={strings.businessAdmin.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <ImagePickerField label={strings.businessAdmin.logo} hint={strings.businessAdmin.logoHint} loadExisting={loadLogo} value={logo} onChange={setLogo} testID="business-logo" />
        <ImagePickerField label={strings.businessAdmin.signature} hint={strings.businessAdmin.signatureHint} loadExisting={loadSignature} value={signature} onChange={setSignature} testID="business-signature" />

        {isEdit ? (
          <View style={styles.switchRow}>
            <AppText style={styles.flex}>{strings.businessAdmin.active}</AppText>
            <Switch testID="business-active" value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primaryLight, false: colors.border }} thumbColor={isActive ? colors.primary : colors.surface} />
          </View>
        ) : (
          <View style={styles.block}>
            <AppText variant="heading">{strings.businessAdmin.team}</AppText>
            <AppText variant="caption" color="textMuted" style={styles.hint}>
              {strings.businessAdmin.teamHint}
            </AppText>
            <TeamPicker
              people={people}
              memberIds={memberIds}
              employeeIds={employeeIds}
              onToggleMember={id => setMemberIds(ids => toggleId(ids, id))}
              onToggleEmployee={id => setEmployeeIds(ids => toggleId(ids, id))}
              error={teamError}
            />
          </View>
        )}

        <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="business-save" />
        {existing ? (
          <>
            <Spacer size="sm" />
            <PrimaryButton title={strings.businessAdmin.delete} variant="ghost" onPress={() => setConfirmDelete(true)} testID="business-delete" />
          </>
        ) : null}
        <ConfirmDialog visible={confirmDelete} title={strings.businessAdmin.deleteTitle} message={strings.businessAdmin.deleteBody} confirmLabel={strings.businessAdmin.delete} destructive loading={submitting} onConfirm={onDelete} onCancel={() => setConfirmDelete(false)} />
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { marginBottom: spacing.lg },
  hint: { marginBottom: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
});
