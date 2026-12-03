import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useAppSelector } from '../../store/hooks';
import { selectCanAny } from '../../store/selectors/businessSelectors';
import { spacing } from '../../theme/spacing';
import type { PermissionKey } from '../../types/api';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { Icon } from '../common/Icon';

/** Anyone holding one of these can open the expense list (mirrors the server rule in ExpenseService.ListAsync). */
export const EXPENSE_ENTRY_PERMISSIONS: readonly PermissionKey[] = ['ViewExpenseTotal', 'ViewMemberWiseExpenses', 'AddExpenses'];

interface BusinessModulesCardProps {
  businessId: number;
  onOpenExpenses: () => void;
  onOpenCatalog?: () => void;
}

/** Entry points to the business modules. Rows appear only for what the caller may use (the API still enforces it). */
export function BusinessModulesCard({ businessId, onOpenExpenses, onOpenCatalog }: BusinessModulesCardProps) {
  const canExpenses = useAppSelector(selectCanAny(businessId, EXPENSE_ENTRY_PERMISSIONS));
  const canCatalog = useAppSelector(selectCanAny(businessId, ['ViewProducts']));
  if (!canExpenses && !(canCatalog && onOpenCatalog)) {
    return null;
  }
  return (
    <Card testID="business-modules">
      {canExpenses ? (
        <Pressable testID="open-expenses" accessibilityRole="button" accessibilityLabel={strings.modules.expenses} onPress={onOpenExpenses} style={styles.row}>
          <View style={styles.text}>
            <AppText variant="bodyStrong">{strings.modules.expenses}</AppText>
            <AppText variant="caption" color="textMuted">
              {strings.modules.expensesHint}
            </AppText>
          </View>
          <Icon name="chevronRight" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {canCatalog && onOpenCatalog ? (
        <Pressable testID="open-catalog" accessibilityRole="button" accessibilityLabel={strings.modules.catalog} onPress={onOpenCatalog} style={styles.row}>
          <View style={styles.text}>
            <AppText variant="bodyStrong">{strings.modules.catalog}</AppText>
            <AppText variant="caption" color="textMuted">
              {strings.modules.catalogHint}
            </AppText>
          </View>
          <Icon name="chevronRight" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  text: { flex: 1 },
});
