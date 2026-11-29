import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ErrorState } from '../../components/common/ErrorState';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { strings } from '../../constants/strings';
import { bootstrapSession } from '../../store/actions/authActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';

/** Shown when the session could not be restored for a reason other than "not signed in" (typically no connection). */
export function SplashErrorScreen() {
  const dispatch = useAppDispatch();
  const error = useAppSelector(s => s.auth.error);
  return (
    <View style={styles.root} testID="splash-error-screen">
      <BrandLogo variant="emblem" width={dimensions.logoAuth} />
      <ErrorState message={error?.message ?? strings.common.offline} onRetry={() => dispatch(bootstrapSession())} />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' } });
