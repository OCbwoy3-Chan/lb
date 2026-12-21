import { useLingui } from '@lingui/react';
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { atoms as a, useTheme } from '@/alf';
import { pageMessages } from '@/i18n/messages';
import MiniPlayer from './mini-player';

export default function AppTabs() {
  const { _ } = useLingui();
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const web = Platform.OS === 'web';

  return (
    <Tabs style={[a.flex_1, { backgroundColor: palette.background, paddingTop: web ? 0 : insets.top, paddingBottom: web ? 0 : insets.bottom }]}>
      <TabSlot style={a.flex_1} />
      <View nativeID="music-mini-player" style={[a.self_center, a.rounded_full, { width: '94%', maxWidth: 440, height: 58 },
        web ? [a.absolute, { bottom: 86 }] : { marginTop: 6, backgroundColor: palette.surface, borderColor: palette.separator, borderWidth: 1 }]}>
        <MiniPlayer />
      </View>
      <TabList asChild>
        <View nativeID="music-tab-bar" style={StyleSheet.flatten([
          a.self_center, a.flex_row, a.rounded_full, { width: '94%', maxWidth: 440, padding: 5 },
          web ? [a.absolute, { bottom: 16 }] : { marginVertical: 6, backgroundColor: palette.surface, borderColor: palette.separator, borderWidth: 1 },
        ])}>
          <TabTrigger name="home" href="/(tabs)" asChild>
            <TabButton label={_(pageMessages.home)} icon={{ android: 'home', web: 'home' }} />
          </TabTrigger>
          <TabTrigger name="new" href="/new" asChild>
            <TabButton label={_(pageMessages.new)} icon={{ android: 'auto_awesome', web: 'auto_awesome' }} />
          </TabTrigger>
          <TabTrigger name="radio" href="/radio" asChild>
            <TabButton label={_(pageMessages.radio)} icon={{ android: 'radio', web: 'radio' }} />
          </TabTrigger>
          <TabTrigger name="library" href="/library" asChild>
            <TabButton label={_(pageMessages.library)} icon={{ android: 'library_music', web: 'library_music' }} />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <TabButton label={_(pageMessages.search)} icon={{ android: 'search', web: 'search' }} />
          </TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'> & {
  label: string;
  icon: SymbolViewProps['name'];
};

function TabButton({ label, icon, isFocused, ...props }: TabButtonProps) {
  const t = useTheme();
  const color = isFocused ? t.palette.accent : t.palette.textSecondary;

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [
        a.flex_1, a.items_center, a.justify_center, a.rounded_full, a.gap_2,
        { minHeight: 54 },
        isFocused && t.atoms.bg_selected,
        pressed && { opacity: 0.65 },
      ]}>
      <SymbolView name={icon} tintColor={color} size={24} />
      <Text style={[a.text_tab_label, a.font_semibold, isFocused ? t.atoms.text_accent : t.atoms.text_secondary]}>{label}</Text>
    </Pressable>
  );
}
