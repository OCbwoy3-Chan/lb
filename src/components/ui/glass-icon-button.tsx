import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/alf';

type GlassIconButtonProps = PropsWithChildren<{
  accessibilityLabel: string;
  onPress: () => void;
}>;

export function GlassIconButton({ accessibilityLabel, onPress, children }: GlassIconButtonProps) {
  const { palette } = useTheme();
  const glassAvailable = isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
  const content = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.content, !glassAvailable && pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  );

  return glassAvailable ? (
    <GlassView isInteractive glassEffectStyle="regular" style={styles.circle}>
      {content}
    </GlassView>
  ) : (
    <View style={[styles.circle, { backgroundColor: palette.surface, borderColor: palette.separator, borderWidth: StyleSheet.hairlineWidth }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 44, height: 44, borderRadius: 22 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
