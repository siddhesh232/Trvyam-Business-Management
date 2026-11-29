import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, View } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { BrandLogo } from '../../components/common/BrandLogo';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { strings } from '../../constants/strings';
import { spacing } from '../../theme/spacing';

/**
 * Animated splash shown while the stored session is restored. It uses the same background colour and a centred logo like
 * the native launch screen, so the hand-over looks like one continuous screen.
 */
export function SplashScreen() {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 7, useNativeDriver: true }),
    ]).start();
  }, [opacity, scale]);

  return (
    <View style={styles.root} testID="splash-screen">
      <Animated.View style={[styles.logoWrap, { opacity, transform: [{ scale }] }]}>
        <BrandLogo variant="full" width={dimensions.logoSplash} />
      </Animated.View>
      <Animated.View style={[styles.footer, { opacity }]}>
        <ActivityIndicator color={colors.primary} />
        <AppText variant="caption" color="textMuted" style={styles.name}>
          {strings.appName}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center' },
  root: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', bottom: spacing.xxxl, alignItems: 'center', gap: spacing.sm },
  name: { letterSpacing: 1 },
});
