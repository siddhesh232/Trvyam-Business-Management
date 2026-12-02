import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { fetchMemberPermissions, saveMemberPermissions } from '../../store/actions/businessAdminActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { spacing } from '../../theme/spacing';
import type { MemberPermissions, PermissionKey } from '../../types/api';
import { groupsForRole } from '../../utils/permissions';

type Props = NativeStackScreenProps<BusinessStackParamList, 'MemberPermissions'>;

/** The Admin decides, flag by flag, what one person may do in one business. Deny by default; the API enforces every flag. */
export function MemberPermissionsScreen({ route, navigation }: Props) {
  const { businessId, userId, name, role } = route.params;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const [permissions, setPermissions] = useState<MemberPermissions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    const result = await dispatch(fetchMemberPermissions({ businessId, userId }));
    if (fetchMemberPermissions.fulfilled.match(result)) {
      setPermissions(result.payload);
    } else {
      setLoadError(result.payload?.message ?? strings.common.somethingWrong);
    }
  }, [dispatch, businessId, userId]);

  useEffect(() => {
    if (isAdmin) {
      load();
    }
  }, [isAdmin, load]);

  const toggle = (key: PermissionKey, value: boolean) => setPermissions(p => (p ? { ...p, [key]: value } : p));

  const save = async () => {
    if (!permissions) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    const result = await dispatch(saveMemberPermissions({ businessId, userId, permissions }));
    setSaving(false);
    if (saveMemberPermissions.fulfilled.match(result)) {
      navigation.goBack();
    } else {
      setSaveError(result.payload?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      <RequireAdmin fallback={<ErrorState message={strings.members.adminOnly} />}>
        {loadError ? (
          <ErrorState message={loadError} onRetry={load} />
        ) : !permissions ? (
          <Loader />
        ) : (
          <View testID="permissions-editor">
            <AppText variant="title">{name ?? strings.businessAdmin.permissionsTitle}</AppText>
            <AppText variant="caption" color="textMuted" style={styles.hint}>
              {role === 'Employee' ? strings.businessAdmin.permissionsHelpEmployee : strings.businessAdmin.permissionsHelpMember}
            </AppText>
            {saveError ? (
              <>
                <InlineMessage tone="error" message={saveError} testID="permissions-error" />
                <Spacer size="md" />
              </>
            ) : null}
            {groupsForRole(role).map(group => (
              <View key={group.title}>
                <SectionHeader title={group.title} />
                {group.options.map(option => (
                  <View key={option.key} style={styles.row}>
                    <AppText style={styles.flex}>{option.label}</AppText>
                    <Switch
                      testID={`perm-${option.key}`}
                      accessibilityLabel={option.label}
                      value={permissions[option.key]}
                      onValueChange={value => toggle(option.key, value)}
                      trackColor={{ true: colors.primaryLight, false: colors.border }}
                      thumbColor={permissions[option.key] ? colors.primary : colors.surface}
                    />
                  </View>
                ))}
              </View>
            ))}
            <Spacer size="xl" />
            <PrimaryButton title={strings.common.save} onPress={save} loading={saving} testID="permissions-save" />
          </View>
        )}
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hint: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
});
