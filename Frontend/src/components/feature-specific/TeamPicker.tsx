import React from 'react';
import { StyleSheet, View } from 'react-native';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import type { Member } from '../../types/api';
import { AppText } from '../common/AppText';
import { Chip } from '../inputs/Chip';

interface TeamPickerProps {
  people: Member[];
  memberIds: number[];
  employeeIds: number[];
  onToggleMember: (id: number) => void;
  onToggleEmployee: (id: number) => void;
  error?: string | null;
}

/** Choose who works in a business: Members (at least one) and Employees (view-only). */
export function TeamPicker({ people, memberIds, employeeIds, onToggleMember, onToggleEmployee, error }: TeamPickerProps) {
  const members = people.filter(p => p.role === 'Member');
  const employees = people.filter(p => p.role === 'Employee');
  if (people.length === 0) {
    return <AppText color="textMuted">{strings.businessAdmin.noPeople}</AppText>;
  }
  return (
    <View testID="team-picker">
      <AppText variant="label" color="textMuted" style={styles.label}>
        {strings.businessAdmin.membersLabel}
      </AppText>
      <View style={styles.chips}>
        {members.map(p => (
          <Chip key={p.id} label={p.name} selected={memberIds.includes(p.id)} onPress={() => onToggleMember(p.id)} testID={`team-member-${p.id}`} />
        ))}
      </View>
      {employees.length > 0 ? (
        <>
          <AppText variant="label" color="textMuted" style={styles.label}>
            {strings.businessAdmin.employeesLabel}
          </AppText>
          <View style={styles.chips}>
            {employees.map(p => (
              <Chip key={p.id} label={p.name} selected={employeeIds.includes(p.id)} onPress={() => onToggleEmployee(p.id)} testID={`team-employee-${p.id}`} />
            ))}
          </View>
        </>
      ) : null}
      {error ? (
        <AppText color="danger" testID="team-error" style={styles.label}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: spacing.sm, marginBottom: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
