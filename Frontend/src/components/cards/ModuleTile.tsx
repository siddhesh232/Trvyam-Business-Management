import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { radius, spacing } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';
import { AppText } from '../common/AppText';
import { Icon, IconName } from '../common/Icon';

export interface ModuleTileItem {
  key: string;
  title: string;
  hint?: string;
  icon: IconName;
  onPress: () => void;
  testID: string;
}

/** Grid of tappable cards (two per row; the last one stretches when the count is odd). */
export function ModuleTileGrid({ items, testID }: { items: ModuleTileItem[]; testID?: string }) {
  return (
    <View style={styles.grid} testID={testID}>
      {items.map((item, index) => (
        <Pressable
          key={item.key}
          testID={item.testID}
          accessibilityRole="button"
          accessibilityLabel={item.title}
          accessibilityHint={item.hint}
          onPress={item.onPress}
          style={({ pressed }) => [styles.tile, items.length % 2 === 1 && index === items.length - 1 && styles.full, pressed && styles.pressed]}>
          <View style={styles.iconWrap}>
            <Icon name={item.icon} size={22} color={colors.primary} />
          </View>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {item.title}
          </AppText>
          {item.hint ? (
            <AppText variant="caption" color="textMuted" numberOfLines={2}>
              {item.hint}
            </AppText>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  tile: {
    width: '48.5%',
    minHeight: 112,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
    ...shadows.sm,
  },
  full: { width: '100%' },
  pressed: { opacity: 0.85 },
  iconWrap: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
});
