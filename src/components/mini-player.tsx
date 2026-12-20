import { useLingui } from '@lingui/react';
import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { playerMessages } from '@/i18n/messages';
import { AppText } from './ui';

export default function MiniPlayer({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  const { _ } = useLingui();

  return (
    <View style={[a.flex_1, a.flex_row, a.items_center, { paddingHorizontal: compact ? 8 : 12, gap: compact ? 6 : 12 }]}>
      <View style={[a.items_center, a.justify_center, t.atoms.bg_selected, { width: compact ? 28 : 38, height: compact ? 28 : 38, borderRadius: 10 }]}>
        <SymbolView name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }} size={compact ? 16 : 20} tintColor={t.palette.accent} />
      </View>
      <AppText numberOfLines={1} variant={compact ? 'caption' : 'subheadline'} style={[a.flex_1, a.font_semibold]}>
        {_(playerMessages.notPlaying)}
      </AppText>
      {!compact && (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[a.flex_row, a.items_center, { gap: 14, opacity: 0.4 }]}>
          <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={24} tintColor={t.palette.text} />
          <SymbolView name={{ ios: 'forward.fill', android: 'skip_next', web: 'skip_next' }} size={24} tintColor={t.palette.text} />
        </View>
      )}
    </View>
  );
}
