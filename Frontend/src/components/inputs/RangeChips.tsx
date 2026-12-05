import React from 'react';
import { StyleSheet, View } from 'react-native';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';
import type { RangePreset } from '../../utils/dateUtils';
import { Chip } from './Chip';

const PRESETS: { key: RangePreset; label: string }[] = [
  { key: 'all', label: strings.business.rangeAll },
  { key: 'month', label: strings.business.rangeMonth },
  { key: 'last30', label: strings.business.rangeLast30 },
];

interface Props {
  value: RangePreset;
  onChange: (preset: RangePreset) => void;
  /** Chips get the test ids `<testIdPrefix>-all`, `-month`, `-last30`. */
  testIdPrefix: string;
}

/** Date window chips for lists. The windows are in the Indian business day (see rangeForPreset). */
export function RangeChips({ value, onChange, testIdPrefix }: Props) {
  return (
    <View style={styles.row}>
      {PRESETS.map(p => (
        <Chip key={p.key} label={p.label} selected={value === p.key} onPress={() => onChange(p.key)} testID={`${testIdPrefix}-${p.key}`} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
