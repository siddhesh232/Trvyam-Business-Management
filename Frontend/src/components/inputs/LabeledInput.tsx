import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { AppText } from '../common/AppText';

interface LabeledInputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  testID: string;
}

/** Plain controlled input with label and error, for forms whose fields are not known up front (e.g. sale lines). */
export function LabeledInput({ label, error, testID, ...inputProps }: LabeledInputProps) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" color="textMuted" style={styles.label}>
        {label}
      </AppText>
      <View style={[styles.field, error ? styles.fieldError : null]}>
        <TextInput {...inputProps} testID={testID} accessibilityLabel={label} placeholderTextColor={colors.textDisabled} style={styles.input} />
      </View>
      {error ? (
        <AppText variant="caption" color="danger" style={styles.error} testID={`${testID}-error`}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { marginBottom: spacing.xs },
  field: { minHeight: dimensions.inputHeight, justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: spacing.md },
  fieldError: { borderColor: colors.danger },
  input: { ...typography.body, color: colors.text, paddingVertical: spacing.sm },
  error: { marginTop: spacing.xs },
});
