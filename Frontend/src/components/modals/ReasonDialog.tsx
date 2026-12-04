import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { radius, spacing } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { AppText } from '../common/AppText';
import { InlineMessage } from '../common/InlineMessage';
import { LabeledInput } from '../inputs/LabeledInput';

interface ReasonDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** Longest reason the server accepts. */
  maxLength?: number;
  loading?: boolean;
  /** A server message to show inside the dialog (e.g. why the action was refused). */
  error?: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

/** Asks for a reason before a destructive action (reverse a payment, cancel an invoice). The reason is required. */
export function ReasonDialog({ visible, title, message, confirmLabel, maxLength = 300, loading = false, error, onConfirm, onCancel }: ReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState<string | undefined>();

  useEffect(() => {
    if (visible) {
      setReason('');
      setProblem(undefined);
    }
  }, [visible]);

  const submit = () => {
    const trimmed = reason.trim();
    if (trimmed === '') {
      setProblem(strings.common.reasonRequired);
    } else if (trimmed.length > maxLength) {
      setProblem(strings.common.reasonTooLong(maxLength));
    } else {
      setProblem(undefined);
      onConfirm(trimmed);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Dismiss dialog">
          <Pressable style={styles.sheet} onPress={() => undefined} accessibilityViewIsModal>
            <AppText variant="heading">{title}</AppText>
            <AppText color="textMuted" style={styles.message}>
              {message}
            </AppText>
            {error ? <InlineMessage tone="error" message={error} testID="reason-dialog-error" /> : null}
            <LabeledInput label={strings.common.reason} value={reason} onChangeText={setReason} multiline error={problem} testID="reason-input" />
            <PrimaryButton title={confirmLabel} onPress={submit} variant="danger" loading={loading} testID="reason-dialog-confirm" />
            <PrimaryButton title={strings.common.cancel} onPress={onCancel} variant="ghost" disabled={loading} testID="reason-dialog-cancel" />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.sm, ...shadows.lg },
  message: { marginBottom: spacing.sm },
});
