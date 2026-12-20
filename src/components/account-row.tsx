import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { ActivityIndicator, PlatformColor, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/alf';
import { AppText } from './ui';

type AccountRowProps = {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  busy?: boolean;
  onPress: () => void;
};

export function AccountRow({ icon, title, subtitle, busy = false, onPress }: AccountRowProps) {
  const { palette } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: palette.surface }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy, busy }}
        disabled={busy}
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {icon}
        <View style={styles.text}>
          <AppText variant="headline" numberOfLines={2} style={styles.title}>{title}</AppText>
          {subtitle !== undefined && <AppText variant="subheadline" numberOfLines={2} style={{ color: PlatformColor('secondaryLabel') }}>{subtitle}</AppText>}
        </View>
        {busy ? (
          <ActivityIndicator color={palette.accent} />
        ) : (
          <SymbolView name={{ ios: 'chevron.forward' }} size={15} weight="semibold" tintColor="#C7C7CC" />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
  text: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontWeight: '700' },
  pressed: { opacity: 0.55 },
});
