import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { dimensions } from '../../constants/dimensions';
import { AppText } from '../common/AppText';

export function LinkButton({ title, onPress, testID }: { title: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="link"
      onPress={onPress}
      hitSlop={8}
      style={styles.link}>
      <AppText variant="bodyStrong" color="primaryMid">
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({ link: { minHeight: dimensions.tapTarget, justifyContent: 'center', alignItems: 'center' } });
