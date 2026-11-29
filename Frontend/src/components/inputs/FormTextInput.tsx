import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { AppText } from '../common/AppText';
import { Icon } from '../common/Icon';

interface FormTextInputProps<T extends FieldValues> extends Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  /** Adds a show/hide toggle and masks the value. */
  secure?: boolean;
  serverError?: string;
}

/** React Hook Form field with label, themed styling and inline validation message. */
export function FormTextInput<T extends FieldValues>({ control, name, label, secure = false, serverError, ...inputProps }: FormTextInputProps<T>) {
  const [revealed, setRevealed] = useState(false);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => {
        const message = error?.message ?? serverError;
        return (
          <View style={styles.wrapper}>
            <AppText variant="label" color="textMuted" style={styles.label}>
              {label}
            </AppText>
            <View style={[styles.field, message ? styles.fieldError : null]}>
              <TextInput
                {...inputProps}
                testID={inputProps.testID ?? `input-${String(name)}`}
                accessibilityLabel={label}
                value={(value as string | undefined) ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry={secure && !revealed}
                placeholderTextColor={colors.textDisabled}
                style={styles.input}
              />
              {secure ? (
                <Pressable accessibilityRole="button" accessibilityLabel={revealed ? 'Hide password' : 'Show password'} onPress={() => setRevealed(v => !v)} hitSlop={8}>
                  <Icon name={revealed ? 'eyeOff' : 'eye'} size={20} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            {message ? (
              <AppText variant="caption" color="danger" style={styles.error} testID={`error-${String(name)}`}>
                {message}
              </AppText>
            ) : null}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: dimensions.inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  fieldError: { borderColor: colors.danger },
  input: { flex: 1, ...typography.body, color: colors.text, paddingVertical: spacing.sm },
  error: { marginTop: spacing.xs },
});
