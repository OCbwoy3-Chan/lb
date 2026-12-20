import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { playerMessages } from '@/i18n/messages';
import { usePlayer } from '@/music/player-provider';
import { SongArtwork } from './song-artwork';
import { AppText } from './ui';

export default function MiniPlayer({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  const { _ } = useLingui();
  const { song, busy, available, canSkipNext, toggle, skipNext } = usePlayer();
  const disabled = !available || !song || busy;
  const nextDisabled = disabled || !canSkipNext;

  return (
    <View style={[a.flex_1, a.flex_row, a.items_center, { paddingHorizontal: compact ? 8 : 12, gap: compact ? 6 : 12 }]}>
      <SongArtwork coverArt={song?.coverArt} size={32} />
      <View style={a.flex_1}>
        <AppText numberOfLines={1} variant={compact ? 'caption' : 'subheadline'} style={a.font_semibold}>
          {song?.title || _(playerMessages.notPlaying)}
        </AppText>
        {!!song?.artist && <AppText numberOfLines={1} variant="caption" tone="secondary">{song.artist}</AppText>}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={song?.isPlaying ? _(msg`Pause`) : _(msg`Play`)}
        accessibilityState={{ disabled, busy }}
        disabled={disabled}
        onPress={toggle}
        style={({ pressed }) => [styles.control, compact && styles.compactControl, { opacity: busy ? 1 : disabled || pressed ? 0.4 : 1 }]}
      >
        {busy ? <ActivityIndicator color={t.palette.accent} /> : (
          <SymbolView
            name={song?.isPlaying ? { ios: 'pause.fill', android: 'pause', web: 'pause' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
            size={compact ? 18 : 24}
            tintColor={t.palette.text}
          />
        )}
      </Pressable>
      {!compact && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={_(msg`Next song`)}
          accessibilityState={{ disabled: nextDisabled }}
          disabled={nextDisabled}
          onPress={skipNext}
          style={({ pressed }) => [styles.control, { opacity: nextDisabled || pressed ? 0.4 : 1 }]}
        >
          <SymbolView name={{ ios: 'forward.fill', android: 'skip_next', web: 'skip_next' }} size={24} tintColor={t.palette.text} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  control: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44 },
  compactControl: { width: 32, height: 38 },
});
