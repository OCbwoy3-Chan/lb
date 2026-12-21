import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { VideoAirPlayButton } from 'expo-video';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlayerSlider } from '@/components/player-slider';
import { SongArtwork } from '@/components/song-artwork';
import { AppText } from '@/components/ui';
import { playerMessages } from '@/i18n/messages';
import { usePlaybackTimeline, usePlayer } from '@/music/player-provider';
import { useSongs } from '@/music/use-songs';

const foreground = '#F9F4FF';
const muted = '#BBAACB';
const accent = '#C3A6FF';

function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const { _ } = useLingui();
  const player = usePlayer();
  const [showQueue, setShowQueue] = useState(false);
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableHeight = height - insets.top - insets.bottom;
  const artworkSize = Math.max(100, Math.min(width - 72, availableHeight - 460, 420));
  const queueHeight = Math.max(130, availableHeight - 550 - Math.max(0, fontScale - 1) * 100);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <PlayerButton label={_(msg`Close player`)} icon={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
          color={muted} onPress={close} />
        <AppText variant="subheadline" style={styles.headerTitle}>{_(msg`Now playing`)}</AppText>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.body}>
          {showQueue ? (
            <View style={styles.queuePanel}>
              <TrackDetails compact />
              <PlayerQueue height={queueHeight} />
            </View>
          ) : (
            <>
              <View style={styles.artworkArea}>
                <View style={styles.artworkFrame}>
                  <SongArtwork coverArt={player.song?.coverArt} size={artworkSize} radius={22} />
                </View>
              </View>
              <TrackDetails />
            </>
          )}
          <PlaybackControls key={player.song?.id} />
          <View style={styles.footer}>
            {Platform.OS === 'ios' && (
              <View style={styles.footerItem}>
                <View style={styles.routeButton}>
                  <VideoAirPlayButton tint={muted} activeTint={accent} prioritizeVideoDevices={false}
                    accessibilityLabel={_(msg`AirPlay`)} style={styles.airPlay} />
                </View>
                <AppText variant="caption" style={styles.footerLabel}>{_(msg`AirPlay`)}</AppText>
              </View>
            )}
            <View style={styles.footerItem}>
              <PlayerButton label={_(msg`Up next`)} selected={showQueue}
                icon={{ ios: 'list.bullet', android: 'queue_music', web: 'queue_music' }}
                color={showQueue ? accent : muted} onPress={() => setShowQueue((visible) => !visible)} />
              <AppText variant="caption" style={[styles.footerLabel, showQueue && { color: accent }]}>{_(msg`Up next`)}</AppText>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TrackDetails({ compact = false }: { compact?: boolean }) {
  const { _ } = useLingui();
  const player = usePlayer();
  const favorite = !!player.song?.starred;

  return (
    <View style={[styles.details, compact && styles.compactDetails]}>
      {compact && <SongArtwork coverArt={player.song?.coverArt} size={64} radius={12} />}
      <View style={styles.metadata}>
        <AppText accessibilityRole="header" numberOfLines={2} style={[styles.songTitle, compact && styles.compactTitle]}>
          {player.song?.title || _(playerMessages.notPlaying)}
        </AppText>
        {!!player.song?.artist && <AppText numberOfLines={2} style={styles.artist}>{player.song.artist}</AppText>}
      </View>
      <PlayerButton label={favorite ? _(msg`Remove from favorites`) : _(msg`Add to favorites`)}
        icon={favorite ? { ios: 'star.fill', android: 'star', web: 'star' } : { ios: 'star', android: 'star_border', web: 'star_border' }}
        color={favorite ? accent : foreground} selected={favorite} disabled={!player.song || player.favoriteBusy}
        busy={player.favoriteBusy} onPress={player.toggleFavorite} />
    </View>
  );
}

function PlayerQueue({ height }: { height: number }) {
  const { _ } = useLingui();
  const player = usePlayer();
  const { query } = useSongs();
  const [limit, setLimit] = useState(20);
  const upcoming = player.upcoming.slice(0, limit);
  const repeatLabel = player.repeat === 'one' ? _(msg`Repeat song`) : player.repeat === 'all' ? _(msg`Repeat queue`) : _(msg`Repeat off`);

  function loadMore() {
    setLimit((count) => count + 20);
    if (limit >= player.upcoming.length && query.hasNextPage) void query.fetchNextPage();
  }

  return (
    <View style={styles.queue}>
      <View style={styles.queueModes}>
        <QueueModeButton label={_(msg`Shuffle`)} icon={{ ios: 'shuffle', android: 'shuffle', web: 'shuffle' }}
          selected={player.shuffle} disabled={!player.song} onPress={player.toggleShuffle} />
        <QueueModeButton label={repeatLabel}
          icon={player.repeat === 'one' ? { ios: 'repeat.1', android: 'repeat_one', web: 'repeat_one' } : { ios: 'repeat', android: 'repeat', web: 'repeat' }}
          selected={player.repeat !== 'off'} disabled={!player.song} onPress={player.cycleRepeat} />
      </View>
      <AppText accessibilityRole="header" variant="title" style={styles.queueTitle}>{_(msg`Up next`)}</AppText>
      <AppText variant="subheadline" style={styles.queueSubtitle} numberOfLines={1}>{_(msg`From your library`)}</AppText>
      <ScrollView style={{ maxHeight: height }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        {!upcoming.length && (!player.song || !query.hasNextPage) && <AppText style={styles.queueSubtitle}>{_(msg`No upcoming songs`)}</AppText>}
        {upcoming.map((song) => (
          <Pressable key={song.id} accessibilityRole="button" disabled={!player.available || player.busy}
            onPress={() => player.playSong(song.id)} style={({ pressed }) => [styles.queueRow, pressed && styles.pressed]}>
            <SongArtwork coverArt={song.coverArt} size={48} radius={8} />
            <View style={styles.metadata}>
              <AppText numberOfLines={1} variant="headline" style={{ color: foreground }}>{song.title}</AppText>
              {!!song.artist && <AppText numberOfLines={1} variant="subheadline" style={styles.queueSubtitle}>{song.artist}</AppText>}
            </View>
            <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={14} tintColor={muted} />
          </Pressable>
        ))}
        {!!player.song && (upcoming.length < player.upcoming.length || query.hasNextPage) && (
          <Pressable accessibilityRole="button" disabled={query.isFetchingNextPage} onPress={loadMore}
            style={styles.loadMore}>
            {query.isFetchingNextPage ? <ActivityIndicator color={accent} /> : <AppText style={{ color: accent }}>{_(msg`Load more songs`)}</AppText>}
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

function QueueModeButton({ label, icon, selected, disabled, onPress }: {
  label: string;
  icon: SymbolViewProps['name'];
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const color = selected ? accent : muted;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.queueMode, selected && styles.selectedButton, (pressed || disabled) && styles.pressed]}>
      <SymbolView name={icon} size={19} tintColor={color} />
      <AppText variant="subheadline" style={{ color, fontWeight: '600' }}>{label}</AppText>
    </Pressable>
  );
}

function PlaybackControls() {
  const { _ } = useLingui();
  const player = usePlayer();
  const { position, duration, volume, setVolume } = usePlaybackTimeline();
  const [scrubFraction, setScrubFraction] = useState<number | null>(null);
  const disabled = !player.available || !player.song || player.busy;
  const total = duration > 0 ? duration : Math.max(0, player.song?.duration ?? 0);
  const elapsed = scrubFraction === null ? Math.min(position, total) : scrubFraction * total;

  return (
    <View style={styles.controls}>
      <View>
        <PlayerSlider label={_(msg`Playback position`)}
          value={total > 0 ? Math.min(position, total) / total : 0} disabled={disabled || duration <= 0}
          onPreview={setScrubFraction} onChange={(fraction) => player.seek(fraction * duration)} />
        <View style={styles.times}>
          <AppText variant="caption" style={styles.time}>{formatTime(elapsed)}</AppText>
          <AppText variant="caption" style={styles.time}>−{formatTime(total - elapsed)}</AppText>
        </View>
      </View>
      <View style={styles.transport}>
        <PlayerButton label={_(msg`Previous song`)} icon={{ ios: 'backward.fill', android: 'skip_previous', web: 'skip_previous' }}
          size={36} disabled={disabled || !player.canSkipPrevious} onPress={player.skipPrevious} />
        <PlayerButton primary busy={player.busy || (!!player.song && player.pendingSongId === player.song.id)}
          label={player.song?.isPlaying ? _(msg`Pause`) : _(msg`Play`)}
          icon={player.song?.isPlaying ? { ios: 'pause.fill', android: 'pause', web: 'pause' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          size={43} disabled={disabled} onPress={player.toggle} />
        <PlayerButton label={_(msg`Next song`)} icon={{ ios: 'forward.fill', android: 'skip_next', web: 'skip_next' }}
          size={36} disabled={disabled || !player.canSkipNext} onPress={player.skipNext} />
      </View>
      <View style={styles.volume}>
        <SymbolView name={{ ios: 'speaker.fill', android: 'volume_mute', web: 'volume_mute' }} size={17} tintColor={muted} />
        <View style={styles.volumeSlider}>
          <PlayerSlider label={_(msg`Volume`)} value={volume} disabled={!player.available} onChange={setVolume} />
        </View>
        <SymbolView name={{ ios: 'speaker.wave.3.fill', android: 'volume_up', web: 'volume_up' }} size={21} tintColor={muted} />
      </View>
      {!!player.failed && <AppText variant="caption" style={styles.queueSubtitle}>{_(msg`Could not play this song. Check your Navidrome connection and try again.`)}</AppText>}
    </View>
  );
}

function PlayerButton({ label, icon, color = foreground, size = 25, primary, busy, disabled, selected, onPress }: {
  label: string;
  icon: SymbolViewProps['name'];
  color?: string;
  size?: number;
  primary?: boolean;
  busy?: boolean;
  disabled?: boolean;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, busy, selected }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.button, size > 30 && styles.transportButton, primary && styles.primaryButton,
        selected && styles.selectedButton, (pressed || (disabled && !busy)) && styles.pressed]}>
      {busy ? <ActivityIndicator color={primary ? '#27163B' : accent} /> :
        <SymbolView name={icon} tintColor={primary ? '#27163B' : color} size={size} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1C1427' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  headerTitle: { color: muted, fontWeight: '600' },
  headerSpacer: { width: 44 },
  scroll: { flexGrow: 1, paddingHorizontal: 28, paddingBottom: 8, alignItems: 'center' },
  body: { width: '100%', maxWidth: 450, flexGrow: 1, gap: 8 },
  artworkArea: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  artworkFrame: { borderRadius: 22, shadowColor: '#000000', shadowOpacity: 0.3, shadowRadius: 18, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  compactDetails: { paddingTop: 10, paddingBottom: 12 },
  metadata: { gap: 2, flex: 1 },
  songTitle: { color: foreground, fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.5 },
  compactTitle: { fontSize: 20, lineHeight: 26 },
  artist: { color: muted, fontSize: 19, lineHeight: 25 },
  controls: { gap: 10 },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -7 },
  time: { color: muted, fontVariant: ['tabular-nums'], fontWeight: '600' },
  transport: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 4 },
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  transportButton: { width: 68, height: 68 },
  primaryButton: { width: 76, height: 76, borderRadius: 38, backgroundColor: accent },
  selectedButton: { backgroundColor: '#C3A6FF22' },
  volume: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  volumeSlider: { flex: 1 },
  footer: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingTop: 3, paddingBottom: 6 },
  footerItem: { alignItems: 'center', gap: 1 },
  footerLabel: { color: muted },
  routeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  airPlay: { width: 44, height: 44 },
  queuePanel: { flexGrow: 1 },
  queue: { gap: 4, flexGrow: 1 },
  queueModes: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  queueMode: { flex: 1, minHeight: 44, padding: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 16, backgroundColor: '#30253D' },
  queueTitle: { color: foreground, fontSize: 24, lineHeight: 30 },
  queueSubtitle: { color: muted },
  queueRow: { flexDirection: 'row', alignItems: 'center', minHeight: 62, gap: 12, paddingVertical: 6 },
  loadMore: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  pressed: { opacity: 0.48 },
});
