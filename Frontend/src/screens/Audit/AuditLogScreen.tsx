import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { Spacer } from '../../components/common/Spacer';
import { Chip } from '../../components/inputs/Chip';
import { LabeledInput } from '../../components/inputs/LabeledInput';
import { Loader } from '../../components/loaders/Loader';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { fetchAuditLogs } from '../../store/actions/auditActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsAdmin } from '../../store/selectors/authSelectors';
import { selectAudit } from '../../store/selectors/auditSelectors';
import { spacing } from '../../theme/spacing';
import { AUDIT_ACTIONS, AuditAction, AuditLogEntry } from '../../types/api';
import { prettyAuditValues, validFilterDate } from '../../utils/auditValues';
import { formatDateTimeIst } from '../../utils/formatters';

const PAGE_SIZE = 30;
const TONE = { Create: 'success', Update: 'info', Delete: 'danger', Reverse: 'warning', Cancel: 'warning', Login: 'neutral', PermissionChange: 'info' } as const;
const ItemGap = () => <Spacer size="sm" />;

function Values({ label, raw, testID }: { label: string; raw: string | null; testID: string }) {
  const text = prettyAuditValues(raw);
  if (!text) {
    return null;
  }
  return (
    <View style={styles.values}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText variant="caption" selectable testID={testID}>
        {text}
      </AppText>
    </View>
  );
}

function Entry({ item }: { item: AuditLogEntry }) {
  const [open, setOpen] = useState(false);
  const hasValues = Boolean(item.oldValues?.trim() || item.newValues?.trim());
  return (
    <Card testID={`audit-${item.id}`}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(o => !o)} testID={`audit-toggle-${item.id}`}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {item.entityName} #{item.entityId}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {formatDateTimeIst(item.occurredAt)}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {strings.audit.by} {item.userName ?? strings.audit.system}
              {item.businessId ? ` · ${strings.audit.business} ${item.businessId}` : ''}
            </AppText>
          </View>
          <Badge label={strings.audit.action[item.action] ?? item.action} tone={TONE[item.action] ?? 'neutral'} />
        </View>
      </Pressable>
      {open ? (
        <View testID={`audit-details-${item.id}`}>
          {item.ipAddress ? (
            <AppText variant="caption" color="textMuted" style={styles.values}>
              {strings.audit.ip} {item.ipAddress}
            </AppText>
          ) : null}
          <Values label={strings.audit.before} raw={item.oldValues} testID={`audit-old-${item.id}`} />
          <Values label={strings.audit.after} raw={item.newValues} testID={`audit-new-${item.id}`} />
          {!hasValues ? (
            <AppText variant="caption" color="textMuted" style={styles.values}>
              {strings.audit.noValues}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

/** Admin-only, read-only trail of changes across all businesses, newest first, filterable by action, entity and date. */
export function AuditLogScreen() {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector(selectIsAdmin);
  const audit = useAppSelector(selectAudit);
  const [action, setAction] = useState<AuditAction | undefined>(undefined);
  const [entity, setEntity] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const debouncedEntity = useDebouncedValue(entity);
  const entityName = debouncedEntity.trim() || undefined;
  const fromDate = validFilterDate(from);
  const toDate = validFilterDate(to);

  const load = useCallback(() => {
    if (isAdmin) {
      dispatch(fetchAuditLogs({ action, entityName, from: fromDate, to: toDate, page: 1, pageSize: PAGE_SIZE }));
    }
  }, [dispatch, isAdmin, action, entityName, fromDate, toDate]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = () => {
    if (isAdmin && audit.status === 'succeeded' && audit.items.length < audit.total) {
      dispatch(fetchAuditLogs({ action, entityName, from: fromDate, to: toDate, page: audit.page + 1, pageSize: PAGE_SIZE }));
    }
  };

  if (!isAdmin) {
    return (
      <ScreenContainer>
        <EmptyState icon="lock" title={strings.audit.adminOnly} />
      </ScreenContainer>
    );
  }
  const filtered = Boolean(action || entityName || fromDate || toDate);

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <View style={styles.chips}>
          <Chip label={strings.audit.all} selected={!action} onPress={() => setAction(undefined)} testID="audit-action-all" />
          {AUDIT_ACTIONS.map(a => (
            <Chip key={a} label={strings.audit.action[a]} selected={action === a} onPress={() => setAction(action === a ? undefined : a)} testID={`audit-action-${a}`} />
          ))}
        </View>
        <Spacer size="md" />
        <LabeledInput label={strings.audit.entityPlaceholder} value={entity} onChangeText={setEntity} autoCapitalize="none" autoCorrect={false} testID="audit-entity" />
        <View style={styles.dates}>
          <View style={styles.flex}>
            <LabeledInput label={strings.audit.from} value={from} onChangeText={setFrom} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" testID="audit-from" />
          </View>
          <View style={styles.flex}>
            <LabeledInput label={strings.audit.to} value={to} onChangeText={setTo} autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" testID="audit-to" />
          </View>
        </View>
      </View>
      {audit.status === 'loading' && audit.items.length === 0 ? (
        <Loader />
      ) : audit.status === 'failed' && audit.items.length === 0 ? (
        <ErrorState message={audit.error?.message} onRetry={load} />
      ) : (
        <FlatList
          testID="audit-list"
          data={audit.items}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={styles.content}
          ItemSeparatorComponent={ItemGap}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={audit.status === 'loading'} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="inbox" title={filtered ? strings.audit.emptyFiltered : strings.audit.empty} />}
          renderItem={({ item }) => <Entry item={item} />}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dates: { flexDirection: 'row', gap: spacing.md },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  values: { marginTop: spacing.sm },
});
