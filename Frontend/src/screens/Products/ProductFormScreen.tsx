import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Controller, useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { CategoryPicker } from '../../components/inputs/CategoryPicker';
import { Chip } from '../../components/inputs/Chip';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import type { ProductStackParamList } from '../../navigation/types';
import { fetchBusinesses } from '../../store/actions/businessActions';
import { deleteProduct, saveProduct } from '../../store/actions/productActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectBusinesses } from '../../store/selectors/businessSelectors';
import { selectProductById } from '../../store/selectors/productSelectors';
import { spacing } from '../../theme/spacing';
import { fieldErrorFor } from '../../utils/expenseForm';
import { toggleId } from '../../utils/memberForm';
import { emptyProductForm, productToForm, toSaveProductRequest } from '../../utils/productForm';
import { ProductFormValues, productSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<ProductStackParamList, 'ProductForm'>;
const FIELDS = ['name', 'sku', 'category', 'description', 'sellingPrice', 'purchasePrice', 'gstRate', 'hsnCode', 'unit', 'stockQuantity'] as const;

/** Create or edit a catalogue product and choose the businesses that can sell it. Admin only (cost price included). */
export function ProductFormScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const isEdit = productId !== undefined;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const existing = useAppSelector(selectProductById(productId ?? -1));
  const businesses = useAppSelector(selectBusinesses);
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [businessIds, setBusinessIds] = useState<number[]>(existing?.businessIds ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { control, handleSubmit, setError } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: existing ? productToForm(existing) : emptyProductForm(),
  });

  useEffect(() => {
    if (isAdmin) {
      dispatch(fetchBusinesses({ pageSize: 100 }));
    }
  }, [dispatch, isAdmin]);

  if (isEdit && !existing) {
    return <ErrorState message={strings.products.notFound} />;
  }

  const fail = (error: { fieldErrors?: Record<string, string[]> | null; message: string } | undefined) => {
    let placed = false;
    FIELDS.forEach(field => {
      const message = fieldErrorFor(error?.fieldErrors, field);
      if (message) {
        setError(field, { message });
        placed = true;
      }
    });
    if (!placed) {
      setFormError(error?.message ?? strings.common.somethingWrong);
    }
  };

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setFormError(null);
    const result = await dispatch(saveProduct({ id: existing?.id, body: toSaveProductRequest(values, { isActive, businessIds }) }));
    setSubmitting(false);
    if (saveProduct.fulfilled.match(result)) {
      navigation.goBack();
    } else {
      fail(result.payload);
    }
  });

  const onDelete = async () => {
    if (!existing) {
      return;
    }
    setSubmitting(true);
    const result = await dispatch(deleteProduct(existing.id));
    setSubmitting(false);
    setConfirmDelete(false);
    if (deleteProduct.fulfilled.match(result)) {
      navigation.goBack();
    } else {
      setFormError(result.payload?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      <RequireAdmin fallback={<ErrorState message={strings.products.adminOnly} />}>
        {formError ? (
          <>
            <InlineMessage tone="error" message={formError} testID="product-form-error" />
            <Spacer size="lg" />
          </>
        ) : null}

        <FormTextInput control={control} name="name" label={strings.products.name} autoCapitalize="words" />
        <FormTextInput control={control} name="sku" label={strings.products.sku} autoCapitalize="characters" autoCorrect={false} />
        <Controller
          control={control}
          name="category"
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <CategoryPicker label={strings.products.category} value={value} onChange={onChange} canAdd canRemove error={error?.message} testID="product-category" />
          )}
        />
        <FormTextInput control={control} name="description" label={strings.products.description} multiline />
        <FormTextInput control={control} name="sellingPrice" label={strings.products.sellingPrice} keyboardType="decimal-pad" />
        <FormTextInput control={control} name="purchasePrice" label={strings.products.purchasePrice} keyboardType="decimal-pad" />
        <AppText variant="caption" color="textMuted" style={styles.costHint}>
          {strings.products.costHint}
        </AppText>
        <FormTextInput control={control} name="gstRate" label={strings.products.gstRate} keyboardType="decimal-pad" />
        <FormTextInput control={control} name="hsnCode" label={strings.products.hsn} keyboardType="number-pad" />
        <FormTextInput control={control} name="unit" label={strings.products.unit} autoCapitalize="none" />
        <FormTextInput control={control} name="stockQuantity" label={strings.products.stock} keyboardType="decimal-pad" />
        <AppText variant="caption" color="textMuted" style={styles.costHint}>
          {strings.products.stockHint}
        </AppText>

        <View style={styles.switchRow}>
          <AppText style={styles.flex}>{strings.products.active}</AppText>
          <Switch testID="product-active" value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primaryLight, false: colors.border }} thumbColor={isActive ? colors.primary : colors.surface} />
        </View>

        <View style={styles.block}>
          <AppText variant="label" color="textMuted" style={styles.label}>
            {strings.products.availableIn}
          </AppText>
          {businesses.length === 0 ? (
            <AppText color="textMuted">{strings.products.noBusinesses}</AppText>
          ) : (
            <View style={styles.chips}>
              {businesses.map(b => (
                <Chip key={b.id} label={b.name} selected={businessIds.includes(b.id)} onPress={() => setBusinessIds(ids => toggleId(ids, b.id))} testID={`business-${b.id}`} />
              ))}
            </View>
          )}
        </View>

        <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="product-save" />
        {existing ? (
          <>
            <Spacer size="sm" />
            <PrimaryButton title={strings.products.delete} variant="ghost" onPress={() => setConfirmDelete(true)} testID="product-delete" />
          </>
        ) : null}
        <ConfirmDialog visible={confirmDelete} title={strings.products.deleteTitle} message={strings.products.deleteBody} confirmLabel={strings.products.delete} destructive loading={submitting} onConfirm={onDelete} onCancel={() => setConfirmDelete(false)} />
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.xs },
  costHint: { marginTop: -spacing.md, marginBottom: spacing.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
});
