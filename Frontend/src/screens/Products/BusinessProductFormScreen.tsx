import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Controller, useForm } from 'react-hook-form';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { CategoryPicker } from '../../components/inputs/CategoryPicker';
import { FormTextInput } from '../../components/inputs/FormTextInput';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { productService } from '../../services/productService';
import { fetchPermissions } from '../../store/actions/businessActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCan } from '../../store/selectors/businessSelectors';
import { selectCatalogEntry } from '../../store/selectors/productSelectors';
import { spacing } from '../../theme/spacing';
import { serializeError } from '../../store/actions/serializeError';
import { fieldErrorFor } from '../../utils/expenseForm';
import { catalogProductToForm, emptyProductForm, toMemberSaveProductRequest } from '../../utils/productForm';
import { ProductFormValues, productSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<BusinessStackParamList, 'BusinessProductForm'>;
const FIELDS = ['name', 'sku', 'category', 'description', 'sellingPrice', 'purchasePrice', 'gstRate', 'hsnCode', 'unit', 'stockQuantity'] as const;

/**
 * A member adds a product to this business (AddProducts) or edits one already sold here (EditProducts). The cost price
 * can be entered when adding, but is never shown back; availability and which businesses sell it stay with the Admin.
 */
export function BusinessProductFormScreen({ route, navigation }: Props) {
  const { businessId, productId } = route.params;
  const isEdit = productId !== undefined;
  const dispatch = useAppDispatch();
  const allowed = useAppSelector(selectCan(businessId, isEdit ? 'EditProducts' : 'AddProducts'));
  const existing = useAppSelector(selectCatalogEntry(businessId))?.items.find(p => p.id === productId);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: existing ? catalogProductToForm(existing) : emptyProductForm(),
  });

  useEffect(() => {
    dispatch(fetchPermissions(businessId));
  }, [dispatch, businessId]);

  if (!allowed) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.products.noAccess} />
      </ScreenContainer>
    );
  }
  if (isEdit && !existing) {
    return <ErrorState message={strings.products.notFound} />;
  }

  const onSubmit = handleSubmit(async values => {
    setSubmitting(true);
    setFormError(null);
    try {
      const body = toMemberSaveProductRequest(values, isEdit);
      if (isEdit) {
        await productService.updateForBusiness(businessId, productId, body);
      } else {
        await productService.createForBusiness(businessId, body);
      }
      navigation.goBack();   // the catalogue screen reloads when it regains focus
    } catch (e) {
      const error = serializeError(e);
      let placed = false;
      FIELDS.forEach(field => {
        const message = fieldErrorFor(error.fieldErrors, field);
        if (message) {
          setError(field, { message });
          placed = true;
        }
      });
      if (!placed) {
        setFormError(error.message ?? strings.common.somethingWrong);
      }
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <ScreenContainer scroll>
      {formError ? (
        <>
          <InlineMessage tone="error" message={formError} testID="member-product-error" />
          <Spacer size="lg" />
        </>
      ) : null}

      <FormTextInput control={control} name="name" label={strings.products.name} autoCapitalize="words" />
      <FormTextInput control={control} name="sku" label={strings.products.sku} autoCapitalize="characters" autoCorrect={false} />
      <Controller
        control={control}
        name="category"
        render={({ field: { value, onChange }, fieldState: { error } }) => (
          <CategoryPicker label={strings.products.category} value={value} onChange={onChange} canAdd businessId={businessId} error={error?.message} testID="member-product-category" />
        )}
      />
      <FormTextInput control={control} name="description" label={strings.products.description} multiline />
      <FormTextInput control={control} name="sellingPrice" label={strings.products.sellingPrice} keyboardType="decimal-pad" />
      {isEdit ? null : (
        <>
          <FormTextInput control={control} name="purchasePrice" label={strings.products.purchasePrice} keyboardType="decimal-pad" />
          <AppText variant="caption" color="textMuted" style={styles.hint}>
            {strings.products.memberCostHint}
          </AppText>
        </>
      )}
      <FormTextInput control={control} name="gstRate" label={strings.products.gstRate} keyboardType="decimal-pad" />
      <FormTextInput control={control} name="hsnCode" label={strings.products.hsn} keyboardType="number-pad" />
      <FormTextInput control={control} name="unit" label={strings.products.unit} autoCapitalize="none" />
      <FormTextInput control={control} name="stockQuantity" label={strings.products.stock} keyboardType="decimal-pad" />
      <AppText variant="caption" color="textMuted" style={styles.hint}>
        {strings.products.stockHint}
      </AppText>
      {isEdit ? (
        <AppText variant="caption" color="textMuted" style={styles.note}>
          {strings.products.memberEditHint}
        </AppText>
      ) : null}

      <PrimaryButton title={strings.common.save} onPress={onSubmit} loading={submitting} testID="member-product-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -spacing.md, marginBottom: spacing.lg },
  note: { marginBottom: spacing.lg },
});
