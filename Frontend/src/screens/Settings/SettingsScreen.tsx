import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '../../components/cards/Card';
import { AppText } from '../../components/common/AppText';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { appConstants } from '../../constants/appConstants';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';

const { version } = require('../../../package.json') as { version: string };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AppText variant="caption" color="textMuted">{label}</AppText>
      <AppText selectable>{value}</AppText>
    </View>
  );
}

export function SettingsScreen() {
  return (
    <ScreenContainer scroll edges={['left', 'right']}>
      <AppText variant="heading" style={styles.title}>{strings.settings.about}</AppText>
      <Card>
        <Row label="App" value={appConstants.appName} />
        <Row label={strings.settings.version} value={version} />
        <Row label={strings.settings.environment} value={appConstants.environment} />
        <Row label={strings.settings.server} value={appConstants.apiBaseUrl} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ title: { marginBottom: spacing.md }, row: { paddingVertical: spacing.sm } });
