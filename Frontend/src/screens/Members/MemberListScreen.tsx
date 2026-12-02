import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { RequireAdmin } from '../../components/feature-specific/RequireAdmin';
import { SearchField } from '../../components/inputs/SearchField';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { MemberStackParamList } from '../../navigation/types';
import { fetchMembers } from '../../store/actions/memberActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectMemberState } from '../../store/selectors/memberSelectors';
import { spacing } from '../../theme/spacing';
import { formatMobile } from '../../utils/formatters';

type Props = NativeStackScreenProps<MemberStackParamList, 'MemberList'>;
const PAGE_SIZE = 20;
const ItemGap = () => <Spacer size="sm" />;

/** Admin-only team directory. The API refuses everyone else, this screen is also hidden from them. */
export function MemberListScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const { items, status, error, page, total } = useAppSelector(selectMemberState);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);

  const load = useCallback(() => {
    if (isAdmin) {
      dispatch(fetchMembers({ q: debounced.trim() || undefined, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, debounced, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  // Changes made on the form screens (e.g. business assignment) are reflected when coming back.
  useFocusEffect(
    useCallback(() => {
      if (status === 'succeeded') {
        load();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const loadMore = () => {
    if (isAdmin && status === 'succeeded' && items.length < total) {
      dispatch(fetchMembers({ q: debounced.trim() || undefined, page: page + 1, pageSize: PAGE_SIZE }));
    }
  };

  return (
    <ScreenContainer padded={false}>
      <RequireAdmin fallback={<EmptyState icon="lock" title={strings.members.adminOnly} />}>
        <View style={styles.header}>
          <AppText variant="title">{strings.members.title}</AppText>
          <Spacer size="md" />
          <SearchField value={query} onChangeText={setQuery} placeholder={strings.members.searchPlaceholder} testID="member-search" />
          <Spacer size="md" />
          <PrimaryButton title={strings.members.add} onPress={() => navigation.navigate('MemberForm', {})} testID="add-member" />
        </View>
        {(status === 'loading' || status === 'idle') && items.length === 0 ? (
          <Loader />
        ) : status === 'failed' && items.length === 0 ? (
          <ErrorState message={error?.message} onRetry={load} />
        ) : (
          <FlatList
            testID="member-list"
            data={items}
            keyExtractor={m => String(m.id)}
            contentContainerStyle={styles.content}
            ItemSeparatorComponent={ItemGap}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
            ListEmptyComponent={<EmptyState icon="users" title={debounced ? strings.members.noMatch : strings.members.empty} message={debounced ? undefined : strings.members.emptyHint} />}
            renderItem={({ item }) => (
              <Card testID={`member-${item.id}`} onPress={() => navigation.navigate('MemberForm', { userId: item.id })}>
                <View style={styles.row}>
                  <Avatar name={item.name} size={44} />
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      @{item.username} · {formatMobile(item.mobile)}
                    </AppText>
                  </View>
                  <View style={styles.badges}>
                    <Badge label={item.role} tone="neutral" />
                    {!item.isActive ? <Badge label={strings.members.inactive} tone="warning" /> : null}
                  </View>
                </View>
              </Card>
            )}
          />
        )}
      </RequireAdmin>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badges: { alignItems: 'flex-end', gap: spacing.xs },
});
