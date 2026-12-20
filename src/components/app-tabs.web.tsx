import { useLingui } from '@lingui/react';
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { pageMessages } from '@/i18n/messages';
import '@/global.css';
import MiniPlayer from './mini-player';

export default function AppTabs() {
  const { _ } = useLingui();

  return (
    <Tabs style={a.flex_1}>
      <TabSlot style={a.flex_1} />
      <View nativeID="music-mini-player" style={[a.absolute, a.self_center, a.rounded_full, { bottom: 86, width: '94%', maxWidth: 390, height: 54 }]}>
        <MiniPlayer />
      </View>
      <TabList asChild>
        <View nativeID="music-tab-bar" style={[a.absolute, a.self_center, a.flex_row, a.gap_2, a.rounded_full, { bottom: 16, width: '94%', maxWidth: 390, padding: 5 }]}>
          <TabTrigger name="home" href="/(tabs)/index" asChild>
            <TabButton label={_(pageMessages.home)} icon={{ web: 'home' }} />
          </TabTrigger>
          <TabTrigger name="library" href="/library" asChild>
            <TabButton label={_(pageMessages.library)} icon={{ web: 'library_music' }} />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <TabButton label={_(pageMessages.search)} icon={{ web: 'search' }} />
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
