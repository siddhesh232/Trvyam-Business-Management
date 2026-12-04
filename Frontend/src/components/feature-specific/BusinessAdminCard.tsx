import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { Icon } from '../common/Icon';
import { RequireAdmin } from './RequireAdmin';

interface BusinessAdminCardProps {
  onEdit: () => void;
  onTeam: () => void;
  onAdjustments?: () => void;
}

/** Admin-only entry points for managing one business. */
export function BusinessAdminCard({ onEdit, onTeam, onAdjustments }: BusinessAdminCardProps) {
  return (
    <RequireAdmin>
      <Card testID="business-admin">
        <Pressable testID="edit-business" accessibilityRole="button" onPress={onEdit} style={styles.row}>
          <AppText variant="bodyStrong" style={styles.flex}>
            {strings.businessAdmin.editDetails}
          </AppText>
          <Icon name="chevronRight" size={20} color={colors.textMuted} />
        </Pressable>
        <View style={styles.divider} />
        <Pressable testID="manage-team" accessibilityRole="button" onPress={onTeam} style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{strings.businessAdmin.manageTeam}</AppText>
            <AppText variant="caption" color="textMuted">
              {strings.businessAdmin.manageTeamHint}
            </AppText>
          </View>
          <Icon name="chevronRight" size={20} color={colors.textMuted} />
        </Pressable>
        {onAdjustments ? (
          <>
            <View style={styles.divider} />
            <Pressable testID="manage-adjustments" accessibilityRole="button" onPress={onAdjustments} style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{strings.adjustments.title}</AppText>
                <AppText variant="caption" color="textMuted">
                  {strings.adjustments.hint}
                </AppText>
              </View>
              <Icon name="chevronRight" size={20} color={colors.textMuted} />
            </Pressable>
          </>
        ) : null}
      </Card>
    </RequireAdmin>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
});
