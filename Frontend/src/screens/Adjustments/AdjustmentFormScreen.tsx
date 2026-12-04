import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { InlineMessage } from '../../components/common/InlineMessage';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Chip } from '../../components/inputs/Chip';
import { LabeledInput } from '../../components/inputs/LabeledInput';
import { strings } from '../../constants/strings';
import type { BusinessStackParamList } from '../../navigation/types';
import { createAdjustment } from '../../store/actions/adjustmentActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { spacing } from '../../theme/spacing';
import { ADJUSTMENT_TYPES, AdjustmentDirection } from '../../types/api';
import { AdjustmentDraft, AdjustmentFormErrors, DIRECTION_LABELS, emptyAdjustmentDraft, forcedDirection, toCreateAdjustmentRequest, TYPE_LABELS, validateAdjustment, withType } from '../../utils/adjustmentForm';
import { fieldErrorFor } from '../../utils/expenseForm';

type Props = NativeStackScreenProps<BusinessStackParamList, 'AdjustmentForm'>;
const DIRECTIONS: AdjustmentDirection[] = ['IncreasesProfit', 'DecreasesProfit'];
const SERVER_FIELDS = ['adjustmentDate', 'amount', 'description'] as const;

/** Add an adjustment (Admin). Other income always raises profit and a loss always lowers it; only "Adjustment" lets you choose. */
export function AdjustmentFormScreen({ route, navigation }: Props) {
  const { businessId } = route.params;
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const [draft, setDraft] = useState<AdjustmentDraft>(emptyAdjustmentDraft);
  const [errors, setErrors] = useState<AdjustmentFormErrors | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isAdmin) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.adjustments.adminOnly} />
      </ScreenContainer>
    );
  }
  const locked = forcedDirection(draft.type);

  const onSave = async () => {
    setFormError(null);
    const found = validateAdjustment(draft);
    setErrors(found);
    if (found) {
      return;
    }
    setSubmitting(true);
    const result = await dispatch(createAdjustment({ businessId, body: toCreateAdjustmentRequest(draft) }));
    setSubmitting(false);
    if (createAdjustment.fulfilled.match(result)) {
      navigation.goBack();
      return;
    }
    const error = 'payload' in result ? result.payload : undefined;
    const placed: AdjustmentFormErrors = {};
    SERVER_FIELDS.forEach(field => {
      const message = fieldErrorFor(error?.fieldErrors, field);
      if (message) {
        placed[field] = message;
      }
    });
    if (Object.keys(placed).length > 0) {
      setErrors(placed);
    } else {
      setFormError(error?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <ScreenContainer scroll>
      {formError ? (
        <>
          <InlineMessage tone="error" message={formError} testID="adjustment-form-error" />
          <Spacer size="lg" />
        </>
      ) : null}
      <AppText variant="label" color="textMuted" style={styles.label}>
        {strings.adjustments.type}
      </AppText>
      <View style={styles.chips} testID="adjustment-types">
        {ADJUSTMENT_TYPES.map(t => (
          <Chip key={t} label={TYPE_LABELS[t]} selected={draft.type === t} onPress={() => setDraft(d => withType(d, t))} testID={`adjustment-type-${t}`} />
        ))}
      </View>
      <Spacer size="lg" />
      <AppText variant="label" color="textMuted" style={styles.label}>
        {strings.adjustments.direction}
      </AppText>
      <View style={styles.chips} testID="adjustment-directions">
        {DIRECTIONS.map(d => (
          <Chip key={d} label={DIRECTION_LABELS[d]} selected={draft.direction === d} onPress={() => (locked === null ? setDraft(x => ({ ...x, direction: d })) : undefined)} testID={`adjustment-direction-${d}`} />
        ))}
      </View>
      {locked !== null ? (
        <AppText variant="caption" color="textMuted" style={styles.hint} testID="adjustment-direction-fixed">
          {strings.adjustments.directionFixed}
        </AppText>
      ) : null}
      <Spacer size="lg" />
      <LabeledInput label={strings.adjustments.amount} value={draft.amount} onChangeText={t => setDraft(d => ({ ...d, amount: t }))} keyboardType="decimal-pad" error={errors?.amount} testID="adjustment-amount" />
      <LabeledInput label={strings.adjustments.date} value={draft.adjustmentDate} onChangeText={t => setDraft(d => ({ ...d, adjustmentDate: t }))} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" error={errors?.adjustmentDate} testID="adjustment-date" />
      <LabeledInput label={strings.adjustments.description} value={draft.description} onChangeText={t => setDraft(d => ({ ...d, description: t }))} multiline error={errors?.description} testID="adjustment-description" />
      <Spacer size="md" />
      <PrimaryButton title={strings.adjustments.save} onPress={onSave} loading={submitting} testID="adjustment-save" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.xs },
  hint: { marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
