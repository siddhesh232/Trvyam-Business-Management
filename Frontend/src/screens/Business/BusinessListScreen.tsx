import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { BusinessCard } from '../../components/cards/BusinessCard';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Icon } from '../../components/common/Icon';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { strings } from '../../constants/strings';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BusinessStackParamList } from '../../navigation/types';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useOpenBusiness } from '../../hooks/useOpenBusiness';
import { fetchBusinesses } from '../../store/actions/businessActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectBusinessError, selectBusinesses, selectBusinessStatus } from '../../store/selectors/businessSelectors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

const ItemGap = () => <Spacer size="sm" />;

export function BusinessListScreen() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectBusinesses);
  const status = useAppSelector(selectBusinessStatus);
  const error = useAppSelector(selectBusinessError);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);
  const openBusiness = useOpenBusiness();
  const navigation = useNavigation<NativeStackNavigationProp<BusinessStackParamList>>();

  const load = useCallback(() => {
    dispatch(fetchBusinesses({ q: debounced.trim() || undefined }));
  }, [dispatch, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <AppText variant="title">{strings.business.title}</AppText>
        <Spacer size="md" />
        <View style={styles.search}>
          <Icon name="search" size={18} color={colors.textMuted} />
          <TextInput
            testID="business-search"
            accessibilityLabel={strings.business.searchPlaceholder}
            placeholder={strings.business.searchPlaceholder}
            placeholderTextColor={colors.textDisabled}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>
      </View>

      <View style={styles.newRow}>
        <PrimaryButton title={strings.notifications.title} variant="secondary" onPress={() => navigation.navigate('Notifications')} testID="open-notifications" />
      </View>

      <RequireAdmin>
        <View style={styles.newRow}>
          <PrimaryButton title={strings.businessAdmin.newBusiness} onPress={() => navigation.navigate('BusinessForm', {})} testID="new-business" />
          <PrimaryButton title={strings.customers.allButton} variant="secondary" onPress={() => navigation.navigate('AllCustomers')} testID="all-customers" />
        </View>
      </RequireAdmin>

      {status === 'loading' && items.length === 0 ? (
        <Loader />
      ) : status === 'failed' && items.length === 0 ? (
        <ErrorState message={error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="business-list"
          data={items}
          keyExtractor={b => String(b.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ItemSeparatorComponent={ItemGap}
          ListEmptyComponent={<EmptyState message={debounced ? 'No business matches your search.' : 'No businesses to show yet.'} />}
          renderItem={({ item }) => <BusinessCard business={item} onPress={() => openBusiness(item.id, item.name)} />}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  newRow: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: dimensions.inputHeight,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: spacing.sm },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
});
