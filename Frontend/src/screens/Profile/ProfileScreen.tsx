import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { strings } from '../../constants/strings';
import type { ProfileStackParamList } from '../../navigation/types';
import { logout } from '../../store/actions/authActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectUser } from '../../store/selectors/authSelectors';
import { spacing } from '../../theme/spacing';
import { formatDate, formatMobile } from '../../utils/formatters';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>;

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <AppText variant="caption" color="textMuted">{label}</AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

export function ProfileScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return null;
  }

  const onConfirmSignOut = async () => {
    setSigningOut(true);
    await dispatch(logout());
  };

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <Avatar name={user.name} size={72} />
        <AppText variant="title">{user.name}</AppText>
        <Badge label={user.role} tone="info" />
      </View>

      <Card>
        <DetailRow label="Username" value={user.username} />
        <DetailRow label="Mobile" value={formatMobile(user.mobile)} />
        {user.email ? <DetailRow label="Email" value={user.email} /> : null}
        {user.dateOfBirth ? <DetailRow label="Date of birth" value={formatDate(user.dateOfBirth)} /> : null}
      </Card>

      <Spacer size="xl" />
      <RequireAdmin>
        <PrimaryButton title={strings.profile.editProfile} variant="secondary" onPress={() => navigation.navigate('EditProfile')} testID="edit-profile-button" />
        <Spacer size="sm" />
        <PrimaryButton title={strings.profile.changePassword} variant="secondary" onPress={() => navigation.navigate('ChangePassword')} testID="change-password-button" />
        <Spacer size="sm" />
        <PrimaryButton title={strings.audit.title} variant="secondary" onPress={() => navigation.navigate('AuditLog')} testID="audit-log-button" />
        <Spacer size="sm" />
      </RequireAdmin>
      <PrimaryButton title={strings.settings.title} variant="secondary" onPress={() => navigation.navigate('Settings')} testID="settings-button" />
      <Spacer size="sm" />
      <PrimaryButton title={strings.auth.signOut} variant="danger" onPress={() => setConfirming(true)} testID="sign-out-button" />

      <ConfirmDialog
        visible={confirming}
        title={strings.auth.signOutConfirmTitle}
        message={strings.auth.signOutConfirmBody}
        confirmLabel={strings.auth.signOut}
        destructive
        loading={signingOut}
        onConfirm={onConfirmSignOut}
        onCancel={() => setConfirming(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  detail: { paddingVertical: spacing.sm },
});
