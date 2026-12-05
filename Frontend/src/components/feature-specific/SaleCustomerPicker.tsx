import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { Card } from '../cards/Card';
import { AppText } from '../common/AppText';
import { InlineMessage } from '../common/InlineMessage';
import { Spacer } from '../common/Spacer';
import { LabeledInput } from '../inputs/LabeledInput';
import { SearchField } from '../inputs/SearchField';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { customerService } from '../../services/customerService';
import { resolveCustomer } from '../../store/actions/customerActions';
import { useAppDispatch } from '../../store/hooks';
import { spacing } from '../../theme/spacing';
import type { Customer } from '../../types/api';
import { fieldErrorFor } from '../../utils/expenseForm';
import { formatMobile } from '../../utils/formatters';

interface Props {
  businessId: number;
  /** True when the member also has ViewCustomers (may list customers); otherwise search needs 2+ characters. */
  canBrowse: boolean;
  canAdd: boolean;
  onSelect: (customer: Customer) => void;
}

const RESULTS = 5;

/**
 * Picks the customer for a new sale. Search is always available (AddSales is what opens this form): members with
 * ViewCustomers browse the list, others use the sale lookup, which needs a search term. Find-or-create by mobile needs
 * AddCustomers (the same rule as the Customers screen). Results are kept locally so the Customers list in the store is not disturbed.
 */
export function SaleCustomerPicker({ businessId, canBrowse, canAdd, onSelect }: Props) {
  const dispatch = useAppDispatch();
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);
  const [results, setResults] = useState<Customer[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [mobileError, setMobileError] = useState<string | undefined>();
  const [nameError, setNameError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const term = debounced.trim();
    if (!canBrowse && term.length < 2) {
      setResults([]);
      setSearchError(null);
      return undefined;
    }
    let cancelled = false;
    (canBrowse ? customerService.list : customerService.saleLookup)(businessId, { q: term || undefined, page: 1, pageSize: RESULTS })
      .then(page => {
        if (!cancelled) {
          setResults(page.items);
          setSearchError(null);
        }
      })
      .catch(error => {
        if (!cancelled) {
          setSearchError(error?.message ?? strings.common.somethingWrong);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [businessId, canBrowse, debounced]);

  const findOrAdd = async () => {
    const digits = mobile.replace(/\D/g, '');
    setMobileError(undefined);
    setNameError(undefined);
    setFormError(null);
    if (digits.length < 10 || digits.length > 15) {
      setMobileError(strings.sales.mobileInvalid);
      return;
    }
    setBusy(true);
    const result = await dispatch(resolveCustomer({ businessId, body: { mobile: mobile.trim(), name: name.trim() || null, address: null, stateCode: null, gstin: null } }));
    setBusy(false);
    if (resolveCustomer.fulfilled.match(result)) {
      onSelect(result.payload.customer);
      return;
    }
    const error = result.payload;
    const forName = fieldErrorFor(error?.fieldErrors, 'name');
    const forMobile = fieldErrorFor(error?.fieldErrors, 'mobile');
    if (forName || forMobile) {
      setNameError(forName);
      setMobileError(forMobile);
    } else {
      setFormError(error?.message ?? strings.common.somethingWrong);
    }
  };

  return (
    <View testID="sale-customer-picker">
      <SearchField value={query} onChangeText={setQuery} placeholder={strings.sales.searchCustomers} testID="sale-customer-search" />
      <Spacer size="sm" />
      {searchError ? <InlineMessage tone="error" message={searchError} testID="sale-customer-search-error" /> : null}
      {!canBrowse && query.trim().length < 2 ? (
        <AppText variant="caption" color="textMuted" testID="sale-customer-search-hint">
          {strings.sales.typeToSearchCustomers}
        </AppText>
      ) : null}
      {results.map(c => (
        <View key={c.id} style={styles.result}>
          <Card testID={`sale-customer-${c.id}`} onPress={() => onSelect(c)}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {c.name}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {formatMobile(c.mobile)}
            </AppText>
          </Card>
        </View>
      ))}
      {canAdd ? (
        <View style={styles.addBlock}>
          <AppText variant="bodyStrong" style={styles.addTitle}>
            {strings.sales.findOrAdd}
          </AppText>
          {formError ? <InlineMessage tone="error" message={formError} testID="sale-customer-form-error" /> : null}
          <LabeledInput label={strings.sales.mobile} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" error={mobileError} testID="sale-new-mobile" />
          <LabeledInput label={strings.sales.newCustomerName} value={name} onChangeText={setName} autoCapitalize="words" error={nameError} testID="sale-new-name" />
          <PrimaryButton title={strings.sales.useCustomer} variant="secondary" onPress={findOrAdd} loading={busy} testID="sale-new-customer-use" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  result: { marginBottom: spacing.sm },
  addBlock: { marginTop: spacing.lg },
  addTitle: { marginBottom: spacing.sm },
});
