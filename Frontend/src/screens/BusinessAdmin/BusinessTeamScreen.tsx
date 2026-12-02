import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { TeamPicker } from '../../components/feature-specific/TeamPicker';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { setBusinessMembers } from '../../store/actions/businessAdminActions';
import { fetchMembers } from '../../store/actions/memberActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectBusinessDetail } from '../../store/selectors/businessSelectors';
import { selectMembers } from '../../store/selectors/memberSelectors';
import { spacing } from '../../theme/spacing';
import { toggleId } from '../../utils/memberForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'BusinessTeam'>;

/** Who works in the business, and a way into each person's permissions. Saving REPLACES the team (the server needs >= 1 Member). */
export function BusinessTeamScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const detail = useAppSelector(selectBusinessDetail(businessId));
  const everyone = useAppSelector(selectMembers);
  const [memberIds, setMemberIds] = useState<number[]>(() => (detail?.members ?? []).filter(m => m.role === 'Member').map(m => m.userId));
  const [employeeIds, setEmployeeIds] = useState<number[]>(() => (detail?.members ?? []).filter(m => m.role === 'Employee').map(m => m.userId));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) {
      dispatch(fetchMembers({ pageSize: 100 }));
    }
  }, [dispatch, isAdmin]);

  if (!detail) {
    return <ErrorState message={strings.businessAdmin.notFound} />;
  }

  // Active people, plus anyone already assigned (so an inactive assignee is never dropped by accident).
  const assignedIds = detail.members.map(m => m.userId);
  const people = everyone.filter(p => p.role !== 'Admin' && (p.isActive || assignedIds.includes(p.id)));

  const save = async () => {
    if (memberIds.length === 0) {
      setError(strings.businessAdmin.needMember);
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await dispatch(setBusinessMembers({ id: businessId, body: { memberIds, employeeIds } }));
    setSubmitting(false);
    if (setBusinessMembers.fulfilled.match(result)) {
      navigation.goBack();
    } else {
      setError(result.payload?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      <RequireAdmin fallback={<ErrorState message={strings.members.adminOnly} />}>
        <AppText variant="title">{detail.name}</AppText>
        <AppText variant="caption" color="textMuted" style={styles.hint}>
          {strings.businessAdmin.teamHint}
        </AppText>
        {error ? (
          <>
            <InlineMessage tone="error" message={error} testID="team-save-error" />
            <Spacer size="md" />
          </>
        ) : null}
        <TeamPicker
          people={people}
          memberIds={memberIds}
          employeeIds={employeeIds}
          onToggleMember={id => setMemberIds(ids => toggleId(ids, id))}
          onToggleEmployee={id => setEmployeeIds(ids => toggleId(ids, id))}
        />
        <Spacer size="lg" />
        <PrimaryButton title={strings.businessAdmin.saveTeam} onPress={save} loading={submitting} testID="team-save" />

        <SectionHeader title={strings.businessAdmin.assigned} />
        {detail.members.length === 0 ? <AppText color="textMuted">{strings.businessAdmin.noAssigned}</AppText> : null}
        {detail.members.map(m => (
          <Card
            key={m.userId}
            testID={`assigned-${m.userId}`}
            style={styles.assigned}
            onPress={() => navigation.navigate('MemberPermissions', { businessId, userId: m.userId, name: m.name, role: m.role })}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{m.name}</AppText>
                <AppText variant="caption" color="textMuted">
                  @{m.username} · {m.role}
                </AppText>
              </View>
              <AppText variant="label" color="primary">
                {strings.businessAdmin.permissions}
              </AppText>
            </View>
          </Card>
        ))}
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hint: { marginBottom: spacing.md },
  assigned: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
