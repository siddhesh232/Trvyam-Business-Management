import React, { useEffect, useRef } from 'react';
import { Dimensions, KeyboardAvoidingView, Platform, RefreshControlProps, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { dimensions } from '../../constants/dimensions';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { spacing } from '../../theme/spacing';

interface ScreenContainerProps {
  children: React.ReactNode;
  /** Wrap content in a ScrollView (forms, long pages). Lists should manage their own scrolling (scroll=false). */
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

/** Space kept between the focused field and the top of the keyboard. */
const FOCUS_GAP = 24;

/**
 * Safe-area aware page shell with keyboard handling and a centred, width-limited content column on tablets.
 * On Android the window is not resized for the keyboard (edge-to-edge), so scrolling forms get bottom padding equal
 * to the keyboard height (every field can be scrolled into view) and the focused field is scrolled above the keyboard.
 */
export function ScreenContainer({ children, scroll = false, padded = true, edges = ['top', 'left', 'right'], refreshControl }: ScreenContainerProps) {
  const keyboard = useKeyboardHeight();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const isAndroid = Platform.OS === 'android';

  useEffect(() => {
    if (!isAndroid || !scroll || keyboard === 0) {
      return;
    }
    const focused = TextInput.State.currentlyFocusedInput?.();
    if (!focused || typeof focused.measureInWindow !== 'function') {
      return;
    }
    // Wait one frame so the extra padding is laid out before scrolling.
    const id = requestAnimationFrame(() => {
      focused.measureInWindow((_x, y, _w, h) => {
        const keyboardTop = Dimensions.get('window').height - keyboard;
        const overlap = y + h + FOCUS_GAP - keyboardTop;
        if (overlap > 0) {
          scrollRef.current?.scrollTo({ y: offset.current + overlap, animated: true });
        }
      });
    });
    return () => cancelAnimationFrame(id);
  }, [keyboard, scroll, isAndroid]);

  const content = <View style={[styles.column, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            testID="screen-scroll"
            contentContainerStyle={[styles.scrollContent, isAndroid && keyboard > 0 ? { paddingBottom: keyboard } : null]}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl}
            scrollEventThrottle={16}
            onScroll={e => {
              offset.current = e.nativeEvent.contentOffset.y;
            }}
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
