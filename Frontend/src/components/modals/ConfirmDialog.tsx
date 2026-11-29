import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { radius, spacing } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { AppText } from '../common/AppText';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ visible, title, message, confirmLabel = strings.common.confirm, destructive = false, loading = false, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Dismiss dialog">
        <Pressable style={styles.sheet} onPress={() => undefined} accessibilityViewIsModal>
          <AppText variant="heading">{title}</AppText>
          <AppText color="textMuted" style={styles.message}>
            {message}
          </AppText>
          <View style={styles.actions}>
            <PrimaryButton title={confirmLabel} onPress={onConfirm} variant={destructive ? 'danger' : 'primary'} loading={loading} testID="confirm-dialog-confirm" />
            <PrimaryButton title={strings.common.cancel} onPress={onCancel} variant="ghost" disabled={loading} testID="confirm-dialog-cancel" />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, ...shadows.lg },
  message: { marginTop: spacing.sm, marginBottom: spacing.xl },
  actions: { gap: spacing.sm },
});
