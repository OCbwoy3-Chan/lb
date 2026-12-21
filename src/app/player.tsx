import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { VideoAirPlayButton } from 'expo-video';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlayerAmbientBackground } from '@/components/player-ambient-background';
import { PlayerArtwork } from '@/components/player-artwork';
import { PlayerDismissGesture } from '@/components/player-dismiss-gesture';
import { PlayerDismissHandle } from '@/components/player-dismiss-handle';
import { PlayerSlider } from '@/components/player-slider';
import { SongArtwork } from '@/components/song-artwork';
import { TrackSwipeArea } from '@/components/track-swipe-area';
import { AppText } from '@/components/ui';
import { playerMessages } from '@/i18n/messages';
import { usePlaybackTimeline, usePlaybackVolume, usePlayer } from '@/music/player-provider';
import { useSongs } from '@/music/use-songs';

const foreground = '#FFFFFF';
const muted = '#DFDDE4';
const accent = '#C3A6FF';

function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const { _ } = useLingui();
  const player = usePlayer();
  const [showQueue, setShowQueue] = useState(false);
  const dismissing = useRef(false);
  const dimensions = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const [artworkHeight, setArtworkHeight] = useState<number | null>(null);
  const [bottomHeight, setBottomHeight] = useState(0);
  // Use the bounded area below the dismissal handle, including on native Yoga.
  const width = viewport?.width ?? (Platform.OS === 'web' ? 390 : dimensions.width);
  const viewportHeight = viewport?.height ?? Math.max(0, (Platform.OS === 'web' ? 844 : dimensions.height) - insets.top - insets.bottom - 44);
  const horizontalPadding = width < 360 ? 20 : 28;
  const minimumBodyHeight = bottomHeight > 0 ? bottomHeight + 128 + 16 + 10 + 12 : 0;
  const artworkOverflows = !showQueue && minimumBodyHeight > viewportHeight;
  const bodyHeight = artworkOverflows ? minimumBodyHeight : viewportHeight;
  const availableArtworkHeight = Math.max(1, (artworkHeight ?? bodyHeight - 340) - 16);
  const artworkSize = Math.min(Math.max(1, width - horizontalPadding * 2), 440, availableArtworkHeight);

  const close = useCallback(() => {
    if (dismissing.current) return;
    dismissing.current = true;
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, []);

  const body = (
    <View style={[styles.body, artworkOverflows ? { height: bodyHeight } : styles.boundedBody ]}>
      {showQueue ? (
        <View style={styles.queuePanel}>
          <TrackDetails compact />
          <PlayerQueue />
        </View>
      ) : (
        <View style={styles.artworkArea} onLayout={({ nativeEvent }) => setArtworkHeight(nativeEvent.layout.height)}>
          <TrackSwipeArea style={{ width: artworkSize, height: artworkSize }}>
            <PlayerArtwork coverArt={player.song?.coverArt} size={artworkSize} playing={!!player.song?.isPlaying} />
          </TrackSwipeArea>
        </View>
      )}
      <View style={styles.bottom} onLayout={({ nativeEvent }) => {
        if (!showQueue) setBottomHeight(nativeEvent.layout.height);
      }}>
        {!showQueue && <TrackDetails />}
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
    </View>
  );

  return (
    <GestureHandlerRootView style={styles.root}>
      <PlayerDismissGesture onDismiss={close} headerOnly={showQueue || artworkOverflows} headerHeight={insets.top + 44}>
        <SafeAreaView style={styles.screen}>
          <StatusBar style="light" />
          <PlayerAmbientBackground coverArt={player.song?.coverArt} />
          <View style={styles.header}>
            <PlayerDismissHandle onDismiss={close} />
          </View>
          <View style={[styles.viewport, { paddingHorizontal: horizontalPadding }]} onLayout={({ nativeEvent }) => {
            const { width, height } = nativeEvent.layout;
            if (width > 0 && height > 0) setViewport((previous) => previous?.width === width && previous.height === height ? previous : { width, height });
          }}>
            {artworkOverflows ? (
              <ScrollView style={styles.viewport} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {body}
              </ScrollView>
            ) : body}
          </View>
        </SafeAreaView>
      </PlayerDismissGesture>
    </GestureHandlerRootView>
  );
}

function TrackDetails({ compact = false }: { compact?: boolean }) {
  const { _ } = useLingui();
  const player = usePlayer();
  const favorite = !!player.song?.starred;

  return (
    <View style={[styles.details, compact && styles.compactDetails]}>
      {compact && <SongArtwork coverArt={player.song?.coverArt} size={64} radius={12} />}
      {compact ? (
        <TrackSwipeArea style={styles.metadata} clip>
          <TrackMetadata compact />
        </TrackSwipeArea>
      ) : <View style={styles.metadata}><TrackMetadata /></View>}
      <PlayerButton label={favorite ? _(msg`Remove from favorites`) : _(msg`Add to favorites`)}
        icon={favorite ? { ios: 'star.fill', android: 'star', web: 'star' } : { ios: 'star', android: 'star_border', web: 'star_border' }}
        color={favorite ? accent : foreground} selected={favorite} disabled={!player.song || player.favoriteBusy}
        busy={player.favoriteBusy} onPress={player.toggleFavorite} />
    </View>
  );
}

function TrackMetadata({ compact = false }: { compact?: boolean }) {
  const { _ } = useLingui();
  const { song } = usePlayer();
  return (
    <View style={styles.metadataText}>
      <AppText accessibilityRole="header" numberOfLines={2} style={[styles.songTitle, compact && styles.compactTitle]}>
        {song?.title || _(playerMessages.notPlaying)}
      </AppText>
      {!!song?.artist && <AppText numberOfLines={2} style={styles.artist}>{song.artist}</AppText>}
    </View>
  );
}

function PlayerQueue() {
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
          selected={player.shuffle} disabled={!player.song || player.busy} onPress={player.toggleShuffle} />
        <QueueModeButton label={repeatLabel}
          icon={player.repeat === 'one' ? { ios: 'repeat.1', android: 'repeat_one', web: 'repeat_one' } : { ios: 'repeat', android: 'repeat', web: 'repeat' }}
          selected={player.repeat !== 'off'} disabled={!player.song || player.busy} onPress={player.cycleRepeat} />
      </View>
      <AppText accessibilityRole="header" variant="title" style={styles.queueTitle}>{_(msg`Up next`)}</AppText>
      <AppText variant="subheadline" style={styles.queueSubtitle} numberOfLines={1}>{_(msg`From your library`)}</AppText>
      <ScrollView style={styles.queueList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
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

function PlaybackProgress({ disabled }: { disabled: boolean }) {
  const { _ } = useLingui();
  const player = usePlayer();
  const { position, duration } = usePlaybackTimeline();
  const [scrubFraction, setScrubFraction] = useState<number | null>(null);
  const total = duration > 0 ? duration : Math.max(0, player.song?.duration ?? 0);
  const elapsed = scrubFraction === null ? Math.min(position, total) : scrubFraction * total;

  return (
    <View>
      <PlayerSlider label={_(msg`Playback position`)}
        value={total > 0 ? Math.min(position, total) / total : 0} disabled={disabled || duration <= 0}
        onPreview={setScrubFraction} onChange={(fraction) => player.seek(fraction * duration)} />
      <View style={styles.times}>
        <AppText variant="caption" style={styles.time}>{formatTime(elapsed)}</AppText>
        <AppText variant="caption" style={styles.time}>−{formatTime(total - elapsed)}</AppText>
      </View>
    </View>
  );
}

function PlaybackVolume({ disabled }: { disabled: boolean }) {
  const { _ } = useLingui();
  const { volume, setVolume } = usePlaybackVolume();
  return (
    <View style={styles.volume}>
      <SymbolView name={{ ios: 'speaker.fill', android: 'volume_mute', web: 'volume_mute' }} size={17} tintColor={muted} />
      <View style={styles.volumeSlider}>
        <PlayerSlider label={_(msg`Volume`)} value={volume} disabled={disabled} onChange={setVolume} />
      </View>
      <SymbolView name={{ ios: 'speaker.wave.3.fill', android: 'volume_up', web: 'volume_up' }} size={21} tintColor={muted} />
    </View>
  );
}

function PlaybackControls() {
  const { _ } = useLingui();
  const player = usePlayer();
  const disabled = !player.available || !player.song || player.busy;

  return (
    <View style={styles.controls}>
      <PlaybackProgress disabled={disabled} />
      <View style={styles.transport}>
        <PlayerButton label={_(msg`Previous song`)} icon={{ ios: 'backward.fill', android: 'skip_previous', web: 'skip_previous' }}
          size={32} disabled={disabled || !player.canSkipPrevious} onPress={player.skipPrevious} />
        <PlayerButton primary busy={player.busy || (!!player.song && player.pendingSongId === player.song.id)}
          label={player.song?.isPlaying ? _(msg`Pause`) : _(msg`Play`)}
          icon={player.song?.isPlaying ? { ios: 'pause.fill', android: 'pause', web: 'pause' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          size={40} disabled={disabled} onPress={player.toggle} />
        <PlayerButton label={_(msg`Next song`)} icon={{ ios: 'forward.fill', android: 'skip_next', web: 'skip_next' }}
          size={32} disabled={disabled || !player.canSkipNext} onPress={player.skipNext} />
      </View>
      <PlaybackVolume disabled={!player.available} />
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
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled || !!busy, busy, selected }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.button, size > 30 && styles.transportButton, primary && styles.primaryButton,
        selected && styles.selectedButton, (pressed || (disabled && !busy)) && styles.pressed]}>
      {busy ? <ActivityIndicator color={foreground} /> :
        <SymbolView name={icon} tintColor={color} size={size} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, backgroundColor: '#18181C' },
  header: { width: '100%', maxWidth: 496, alignSelf: 'center', alignItems: 'center' },
  viewport: { flex: 1, minHeight: 0 },
  scroll: { alignItems: 'center' },
  body: { width: '100%', maxWidth: 440, alignSelf: 'center', minHeight: 0, gap: 10, paddingBottom: 12 },
  boundedBody: { flex: 1 },
  artworkArea: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  bottom: { flexShrink: 0, gap: 10 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 6 },
  compactDetails: { paddingTop: 10, paddingBottom: 12 },
  metadata: { gap: 2, flex: 1, minWidth: 0 },
  metadataText: { gap: 2 },
  songTitle: { color: foreground, fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.4 },
  compactTitle: { fontSize: 20, lineHeight: 26 },
  artist: { color: muted, fontSize: 18, lineHeight: 24 },
  controls: { gap: 4, flexShrink: 0 },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -7 },
  time: { color: muted, fontVariant: ['tabular-nums'], fontWeight: '600' },
  transport: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingVertical: 2 },
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  transportButton: { width: 60, height: 60 },
  primaryButton: { width: 68, height: 68, borderRadius: 34 },
  selectedButton: { backgroundColor: '#C3A6FF22' },
  volume: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  volumeSlider: { flex: 1 },
  footer: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingBottom: 2, flexShrink: 0 },
  footerItem: { alignItems: 'center', gap: 1 },
  footerLabel: { color: muted },
  routeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  airPlay: { width: 44, height: 44 },
  queuePanel: { flex: 1, minHeight: 0 },
  queue: { flex: 1, minHeight: 0, gap: 4 },
  queueList: { flex: 1, minHeight: 0 },
  queueModes: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  queueMode: { flex: 1, minHeight: 44, padding: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 16, backgroundColor: '#FFFFFF14' },
  queueTitle: { color: foreground, fontSize: 24, lineHeight: 30 },
  queueSubtitle: { color: muted },
  queueRow: { flexDirection: 'row', alignItems: 'center', minHeight: 62, gap: 12, paddingVertical: 6 },
  loadMore: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  pressed: { opacity: 0.48 },
});
