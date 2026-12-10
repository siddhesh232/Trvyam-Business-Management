import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { strings } from '../../constants/strings';
import { categoryService } from '../../services/productService';
import { radius, spacing } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';
import { typography } from '../../theme/typography';
import type { ProductCategory } from '../../types/api';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { AppText } from '../common/AppText';
import { InlineMessage } from '../common/InlineMessage';

interface CategoryPickerProps {
  /** Selected category name; '' means none (or "all" when used as a filter). */
  value: string;
  onChange: (name: string) => void;
  label?: string;
  /** Text of the empty choice, e.g. "No category" in a form or "All categories" in a filter. */
  emptyLabel?: string;
  /** Show "Add category". Admin: businessId undefined. Member: the business where they hold Add/EditProducts. */
  canAdd?: boolean;
  businessId?: number;
  /** Admin only: remove unused categories from the list. */
  canRemove?: boolean;
  error?: string;
  testID?: string;
}

/** Dropdown over the shared product-category list. Opens a sheet; the list is (re)loaded each time it opens. */
export function CategoryPicker({ value, onChange, label, emptyLabel = strings.products.categoryNone, canAdd = false, businessId, canRemove = false, error, testID = 'category-picker' }: CategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ProductCategory[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await categoryService.list());
      setLoadError(null);
    } catch (e) {
      setLoadError((e as { message?: string })?.message ?? strings.products.categoryLoadFailed);
    }
  }, []);

  useEffect(() => {
    if (open) {
      load();
    }
  }, [open, load]);

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  const add = async () => {
    const name = newName.trim();
    if (!name) {
      return;
    }
    setBusy(true);
    try {
      const created = await categoryService.create(name, businessId);
      setNewName('');
      choose(created.name);
    } catch (e) {
      setLoadError((e as { message?: string })?.message ?? strings.common.somethingWrong);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (category: ProductCategory) => {
    setBusy(true);
    try {
      await categoryService.remove(category.id);
      if (value === category.name) {
        onChange('');
      }
      await load();
    } catch (e) {
      setLoadError((e as { message?: string })?.message ?? strings.common.somethingWrong);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="label" color="textMuted" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label ?? strings.products.categoryTitle}
        accessibilityHint={value || emptyLabel}
        onPress={() => setOpen(true)}
        style={[styles.field, error ? styles.fieldError : null]}>
        <AppText style={styles.flex} color={value ? 'text' : 'textMuted'} numberOfLines={1}>
          {value || emptyLabel}
        </AppText>
        <AppText color="textMuted">▾</AppText>
      </Pressable>
      {error ? (
        <AppText variant="caption" color="danger" style={styles.error} testID={`${testID}-error`}>
          {error}
        </AppText>
      ) : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close category list">
          <Pressable style={styles.sheet} onPress={() => undefined} accessibilityViewIsModal>
            <AppText variant="heading">{strings.products.categoryTitle}</AppText>
            {loadError ? (
              <View style={styles.gapTop}>
                <InlineMessage tone="error" message={loadError} testID={`${testID}-load-error`} />
              </View>
            ) : null}
            <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
              <Option label={emptyLabel} selected={value === ''} onPress={() => choose('')} testID={`${testID}-none`} />
              {items === null && !loadError ? <ActivityIndicator color={colors.primary} style={styles.gapTop} /> : null}
              {items !== null && items.length === 0 ? (
                <AppText color="textMuted" style={styles.gapTop}>
                  {strings.products.categoryEmpty}
                </AppText>
              ) : null}
              {(items ?? []).map(c => (
                <Option
                  key={c.id}
                  label={c.name}
                  selected={value === c.name}
                  onPress={() => choose(c.name)}
                  onRemove={canRemove ? () => remove(c) : undefined}
                  disabled={busy}
                  testID={`${testID}-option-${c.id}`}
                />
              ))}
            </ScrollView>
            {canAdd ? (
              <View style={styles.addRow}>
                <TextInput
                  testID={`${testID}-new`}
                  accessibilityLabel={strings.products.categoryNew}
                  placeholder={strings.products.categoryNew}
                  placeholderTextColor={colors.textDisabled}
                  value={newName}
                  onChangeText={setNewName}
                  maxLength={80}
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={add}
                  style={styles.input}
                />
                <PrimaryButton title={strings.products.categoryAdd} onPress={add} loading={busy} disabled={!newName.trim()} fullWidth={false} testID={`${testID}-add`} />
              </View>
            ) : null}
            <PrimaryButton title={strings.common.cancel} variant="ghost" onPress={() => setOpen(false)} testID={`${testID}-cancel`} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Option({ label, selected, onPress, onRemove, disabled, testID }: { label: string; selected: boolean; onPress: () => void; onRemove?: () => void; disabled?: boolean; testID: string }) {
  return (
    <View style={styles.optionRow}>
      <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.option, selected && styles.optionSelected]}>
        <AppText variant={selected ? 'bodyStrong' : 'body'} color={selected ? 'primary' : 'text'} numberOfLines={1}>
          {label}
        </AppText>
      </Pressable>
      {onRemove ? (
        <Pressable testID={`${testID}-remove`} accessibilityRole="button" accessibilityLabel={`${strings.products.categoryRemove} ${label}`} onPress={onRemove} disabled={disabled} hitSlop={8} style={styles.remove}>
          <AppText variant="caption" color="danger">
            {strings.products.categoryRemove}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.xs },
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: dimensions.inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  fieldError: { borderColor: colors.danger },
  error: { marginTop: spacing.xs },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, maxHeight: '85%', ...shadows.lg },
  list: { marginTop: spacing.md, marginBottom: spacing.md, flexGrow: 0 },
  gapTop: { marginTop: spacing.sm },
  optionRow: { flexDirection: 'row', alignItems: 'center' },
  option: { flex: 1, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: radius.sm },
  optionSelected: { backgroundColor: colors.primaryLight },
  remove: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  input: {
    flex: 1,
    minHeight: dimensions.inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.text,
  },
});
