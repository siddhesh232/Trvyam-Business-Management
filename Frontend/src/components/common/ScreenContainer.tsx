import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControlProps, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { spacing } from '../../theme/spacing';

interface ScreenContainerProps {
  children: React.ReactNode;
  /** Wrap content in a ScrollView (forms, long pages). Lists should manage their own scrolling (scroll=false). */
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

/** Safe-area aware page shell with keyboard handling and a centred, width-limited content column on tablets. */
export function ScreenContainer({ children, scroll = false, padded = true, edges = ['top', 'left', 'right'], refreshControl }: ScreenContainerProps) {
  const content = <View style={[styles.column, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl}
            showsVerticalScrollIndicator={false}>
            {content}
          </ScrollView>
        ) : (
          <View style={styles.flex}>{content}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  column: { flex: 1, width: '100%', maxWidth: dimensions.maxContentWidth, alignSelf: 'center' },
  padded: { paddingHorizontal: dimensions.isCompact ? spacing.md : spacing.lg, paddingVertical: spacing.lg },
});
