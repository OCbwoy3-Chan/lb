import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlayerSlider } from '@/components/player-slider';
import { SongArtwork } from '@/components/song-artwork';
import { AppText } from '@/components/ui';
import { playerMessages } from '@/i18n/messages';
import { usePlaybackTimeline, usePlayer } from '@/music/player-provider';
import { useSongs } from '@/music/use-songs';

const foreground = '#F9F4FF';
const muted = '#BBAACB';
const accent = '#D5B8FF';

function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const { _ } = useLingui();
  const player = usePlayer();
  const [showQueue, setShowQueue] = useState(false);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableHeight = height - insets.top - insets.bottom;
  const artworkSize = Math.min(width - 48, Math.max(160, availableHeight - 430), 440);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={_(msg`Close player`)} onPress={close}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
          <SymbolView name={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }} size={24} tintColor={foreground} />
        </Pressable>
        <AppText variant="headline" style={styles.headerTitle}>{_(msg`Now playing`)}</AppText>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.body}>
          <View style={styles.artworkFrame}>
            <SongArtwork coverArt={player.song?.coverArt} size={artworkSize} radius={20} />
          </View>
          <View style={styles.details}>
            <AppText accessibilityRole="header" numberOfLines={2} style={styles.songTitle}>
              {player.song?.title || _(playerMessages.notPlaying)}
            </AppText>
            {!!player.song?.artist && <AppText numberOfLines={1} style={styles.artist}>{player.song.artist}</AppText>}
            {!!player.song?.album && <AppText variant="caption" numberOfLines={1} style={styles.album}>{player.song.album}</AppText>}
          </View>
          <PlaybackControls key={player.song?.id} />
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showQueue }}
            onPress={() => setShowQueue((visible) => !visible)}
            style={({ pressed }) => [styles.queueButton, pressed && styles.pressed]}>
            <SymbolView name={{ ios: 'list.bullet', android: 'queue_music', web: 'queue_music' }} size={22} tintColor={accent} />
            <AppText variant="headline" style={{ color: accent }}>{_(msg`Up next`)}</AppText>
            <SymbolView name={showQueue ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' } : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }} size={16} tintColor={accent} />
          </Pressable>
          {showQueue && <PlayerQueue />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PlayerQueue() {
  const { _ } = useLingui();
  const player = usePlayer();
  const { items, query } = useSongs();
  const index = items.findIndex((song) => song.id === player.song?.id);
  const upcoming = index >= 0 ? items.slice(index + 1, index + 11) : [];

  return (
    <View style={styles.queue}>
      {!upcoming.length && (index < 0 || !query.hasNextPage) && <AppText style={styles.album}>{_(msg`No upcoming songs`)}</AppText>}
      {upcoming.map((song) => (
        <Pressable key={song.id} accessibilityRole="button" disabled={!player.available || player.busy}
          onPress={() => player.playSong(song.id)} style={({ pressed }) => [styles.queueRow, pressed && styles.pressed]}>
          <SongArtwork coverArt={song.coverArt} size={44} />
          <View style={{ flex: 1 }}>
            <AppText numberOfLines={1} variant="headline" style={{ color: foreground }}>{song.title}</AppText>
            <AppText numberOfLines={1} variant="caption" style={styles.album}>{song.artist}</AppText>
          </View>
          <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={16} tintColor={muted} />
        </Pressable>
      ))}
      {index >= 0 && upcoming.length < 10 && query.hasNextPage && (
        <Pressable accessibilityRole="button" disabled={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()}
          style={styles.queueButton}>
          <AppText style={{ color: accent }}>{_(msg`Load more songs`)}</AppText>
        </Pressable>
      )}
    </View>
  );
}

function PlaybackControls() {
  const { _ } = useLingui();
  const player = usePlayer();
  const { position, duration, volume, setVolume } = usePlaybackTimeline();
  const disabled = !player.available || !player.song || player.busy;
  const elapsed = Math.min(position, duration);

  return (
    <View style={styles.controls}>
      <View>
        <PlayerSlider label={_(msg`Playback position`)}
          value={duration > 0 ? elapsed / duration : 0} disabled={disabled || duration <= 0}
          onChange={(fraction) => player.seek(fraction * duration)} />
        <View style={styles.times}>
          <AppText variant="caption" style={styles.time}>{formatTime(elapsed)}</AppText>
          <AppText variant="caption" style={styles.time}>−{formatTime(duration - elapsed)}</AppText>
        </View>
      </View>
      <View style={styles.transport}>
        <TransportButton label={_(msg`Previous song`)} icon={{ ios: 'backward.end.fill', android: 'skip_previous', web: 'skip_previous' }}
          disabled={disabled || !player.canSkipPrevious} onPress={player.skipPrevious} />
        <TransportButton primary busy={player.busy || (!!player.song && player.pendingSongId === player.song.id)}
          label={player.song?.isPlaying ? _(msg`Pause`) : _(msg`Play`)}
          icon={player.song?.isPlaying ? { ios: 'pause.fill', android: 'pause', web: 'pause' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          disabled={disabled} onPress={player.toggle} />
        <TransportButton label={_(msg`Next song`)} icon={{ ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' }}
          disabled={disabled || !player.canSkipNext} onPress={player.skipNext} />
      </View>
      <View style={styles.volume}>
        <SymbolView name={{ ios: 'speaker.fill', android: 'volume_mute', web: 'volume_mute' }} size={22} tintColor={muted} />
        <View style={styles.volumeSlider}>
          <PlayerSlider label={_(msg`Volume`)} value={volume} disabled={!player.available} onChange={setVolume} />
        </View>
        <SymbolView name={{ ios: 'speaker.wave.3.fill', android: 'volume_up', web: 'volume_up' }} size={22} tintColor={muted} />
      </View>
      {!!player.failed && <AppText variant="caption" style={styles.album}>{_(msg`Could not play this song. Check your Navidrome connection and try again.`)}</AppText>}
    </View>
  );
}

function TransportButton({ label, icon, primary, busy, disabled, onPress }: {
  label: string;
  icon: SymbolViewProps['name'];
  primary?: boolean;
  busy?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, busy }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [primary ? styles.primaryButton : styles.skipButton, (pressed || (disabled && !busy)) && styles.pressed]}>
      {busy ? <ActivityIndicator size="large" color="#291A40" /> :
        <SymbolView name={icon} tintColor={primary ? '#291A40' : foreground} size={primary ? 40 : 32} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#20152E' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 4, paddingBottom: 8 },
  close: { width: 44, height: 44, backgroundColor: '#392A49', borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: foreground, fontSize: 16 },
  headerSpacer: { width: 44 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 12, alignItems: 'center', justifyContent: 'center' },
  body: { width: '100%', maxWidth: 440, gap: 16 },
  artworkFrame: { alignSelf: 'center', borderRadius: 20, shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  details: { gap: 4 },
  songTitle: { color: foreground, fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.5 },
  artist: { color: muted, fontSize: 19, lineHeight: 25, fontWeight: '500' },
  album: { color: muted },
  controls: { gap: 12 },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  time: { color: muted, fontVariant: ['tabular-nums'] },
  transport: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' },
  skipButton: { width: 60, height: 64, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { width: 76, height: 76, borderRadius: 26, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' },
  volume: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  volumeSlider: { flex: 1 },
  queueButton: { flexDirection: 'row', gap: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  queue: { gap: 8 },
  queueRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 12 },
  pressed: { opacity: 0.48 },
});
