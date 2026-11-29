import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import type { BusinessListItem } from '../../types/api';
import { Avatar } from '../common/Avatar';
import { AppText } from '../common/AppText';
import { Badge } from '../common/Badge';
import { Icon } from '../common/Icon';
import { Card } from './Card';

interface BusinessCardProps {
  business: BusinessListItem;
  onPress?: () => void;
}

export function BusinessCard({ business, onPress }: BusinessCardProps) {
  return (
    <Card onPress={onPress} testID={`business-${business.id}`}>
      <View style={styles.row}>
        <Avatar name={business.name} size={48} />
        <View style={styles.body}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {business.name}
          </AppText>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {[business.category, `${business.memberCount} ${strings.business.members}`].filter(Boolean).join(' · ')}
          </AppText>
          {!business.isActive ? <Badge label="Inactive" tone="warning" /> : null}
        </View>
        {onPress ? <Icon name="chevronRight" size={20} color={colors.textMuted} /> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  body: { flex: 1, gap: spacing.xxs },
});
