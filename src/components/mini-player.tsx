import { useLingui } from '@lingui/react';
import { SymbolView } from 'expo-symbols';
import { Text, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { playerMessages } from '@/i18n/messages';

export default function MiniPlayer({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  const { _ } = useLingui();

  return (
    <View style={[a.flex_1, a.flex_row, a.items_center, { paddingHorizontal: 10, gap: 10, minHeight: 48 }]}>
      <View style={[a.items_center, a.justify_center, t.atoms.bg_selected, { width: 36, height: 36, borderRadius: 9 }]}>
        <SymbolView name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }} size={20} tintColor={t.palette.accent} />
      </View>
      <Text numberOfLines={1} style={[a.flex_1, a.font_semibold, t.atoms.text, { fontSize: 15 }]}>
        {_(playerMessages.notPlaying)}
      </Text>
      {!compact && (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[a.flex_row, a.items_center, { gap: 14, opacity: 0.4 }]}>
          <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={24} tintColor={t.palette.text} />
          <SymbolView name={{ ios: 'forward.fill', android: 'skip_next', web: 'skip_next' }} size={24} tintColor={t.palette.text} />
        </View>
      )}
    </View>
  );
}
