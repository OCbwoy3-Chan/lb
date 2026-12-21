import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { playerMessages } from '@/i18n/messages';
import { usePlayer } from '@/music/player-provider';
import { SongArtwork } from './song-artwork';
import { AppText } from './ui';
import { TrackSwipeArea } from './track-swipe-area';

export default function MiniPlayer({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  const { _ } = useLingui();
  const { song, busy, pendingSongId, available, canSkipNext, canSkipPreviousTrack, toggle, skipNext, skipPreviousTrack } = usePlayer();
  const disabled = !available || !song || busy;
  const buffering = busy || (!!song && pendingSongId === song.id);
  const playDisabled = disabled || buffering;
  const nextDisabled = disabled || !canSkipNext;

  return (
    <GestureHandlerRootView style={[a.flex_1, a.flex_row, a.items_center, { paddingHorizontal: compact ? 8 : 12, gap: compact ? 6 : 12 }]}>
      <TrackSwipeArea style={styles.trackArea} clip>
        <Pressable accessibilityRole="button" accessibilityLabel={_(msg`Open player`)}
          accessibilityActions={disabled ? [] : [
            ...(canSkipPreviousTrack ? [{ name: 'previous', label: _(msg`Previous song`) }] : []),
            ...(canSkipNext ? [{ name: 'next', label: _(msg`Next song`) }] : []),
          ]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (disabled) return;
            if (nativeEvent.actionName === 'next' && canSkipNext) skipNext();
            if (nativeEvent.actionName === 'previous' && canSkipPreviousTrack) skipPreviousTrack();
          }}
          onPress={() => router.push('/player')}
          style={({ pressed }) => [styles.song, pressed && { opacity: 0.65 }]}>
          <SongArtwork coverArt={song?.coverArt} size={compact ? 30 : 40} />
          <View style={a.flex_1}>
            <AppText numberOfLines={1} variant={compact ? 'caption' : 'subheadline'} style={a.font_semibold}>
              {song?.title || _(playerMessages.notPlaying)}
            </AppText>
            {!!song?.artist && <AppText numberOfLines={1} variant="caption" tone="secondary">{song.artist}</AppText>}
          </View>
        </Pressable>
      </TrackSwipeArea>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={song?.isPlaying ? _(msg`Pause`) : _(msg`Play`)}
        accessibilityState={{ disabled: playDisabled, busy: buffering }}
        disabled={playDisabled}
        onPress={toggle}
        style={({ pressed }) => [styles.control, compact && styles.compactControl, { opacity: buffering ? 1 : playDisabled || pressed ? 0.4 : 1 }]}
      >
        {buffering ? <ActivityIndicator color={t.palette.accent} /> : (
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
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  trackArea: { flex: 1, minWidth: 0 },
  song: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  control: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44 },
  compactControl: { width: 32, height: 38 },
});
