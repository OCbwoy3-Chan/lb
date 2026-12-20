import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { useTheme } from '@/alf';
import { MusicScreenHeader } from '@/components/music-screen';
import { SongArtwork } from '@/components/song-artwork';
import { AppButton, AppText } from '@/components/ui';
import { pageMessages } from '@/i18n/messages';
import { useConnection } from '@/music/connection-provider';
import { usePlayer } from '@/music/player-provider';
import { useSongs } from '@/music/use-songs';

export default function HomeScreen() {
  const { _ } = useLingui();
  const { palette } = useTheme();
  const { width } = useWindowDimensions();
  const { connection, loading } = useConnection();
  const { query, items } = useSongs();
  const player = usePlayer();
  const featuredWidth = Math.min(300, Math.round(width * 0.72));
  const tileWidth = Math.min(176, Math.round(width * 0.41));

  const picks = useMemo(() => {
    const albums = new Set<string>();
    return items.filter((song) => {
      const key = song.coverArt || (song.album ? `${song.album}:${song.artist}` : song.id);
      if (albums.has(key)) return false;
      albums.add(key);
      return true;
    }).slice(0, 6);
  }, [items]);

  const disabled = !player.available || player.busy;
  const recent = player.recentlyPlayed;
  const featuredIds = new Set(picks.map((song) => song.id));
  const more = items.filter((song) => !featuredIds.has(song.id)).slice(0, 12);
  const shelf = recent.length ? recent : more.length ? more : picks;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <MusicScreenHeader title={pageMessages.home} />
      {loading || (connection && query.isPending) ? (
        <ActivityIndicator style={styles.status} color={palette.accent} />
      ) : !connection ? (
        <View style={[styles.emptyCard, { backgroundColor: palette.groupedBackground }]}>
          <SymbolView name={{ ios: 'music.note.house', android: 'library_music', web: 'library_music' }} size={42} tintColor={palette.accent} />
          <AppText variant="title">{_(msg`Your music lives here`)}</AppText>
          <AppText tone="secondary">{_(msg`Connect Navidrome to browse and play songs from your library.`)}</AppText>
          <AppButton label={_(msg`Connect Navidrome`)} onPress={() => router.push('/account')} />
        </View>
      ) : query.isError && !items.length ? (
        <View style={styles.emptyCard}>
          <AppText tone="secondary">{_(msg`Could not load your Navidrome library.`)}</AppText>
          <AppButton label={_(msg`Try again`)} onPress={() => void query.refetch()} />
        </View>
      ) : !items.length ? (
        <View style={styles.emptyCard}>
          <AppText tone="secondary">{_(msg`Your music library is empty.`)}</AppText>
        </View>
      ) : (
        <>
          <View style={styles.section}>
            <AppText accessibilityRole="header" variant="title" style={styles.heading}>{_(msg`From your library`)}</AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}
              snapToInterval={featuredWidth + 14} decelerationRate="fast">
              {picks.map((song) => {
                const playing = player.song?.id === song.id && player.song.isPlaying;
                return (
                  <Pressable key={song.id} accessibilityRole="button"
                    accessibilityLabel={`${song.title}, ${song.artist ?? ''}`}
                    accessibilityHint={playing ? _(msg`Pause`) : _(msg`Play`)}
                    disabled={disabled} onPress={() => player.playSong(song.id)}
                    style={({ pressed }) => [styles.feature, { width: featuredWidth, opacity: pressed ? 0.8 : 1 }]}>
                    <SongArtwork coverArt={song.coverArt} size={featuredWidth} radius={0} />
                    <View style={styles.featureDetails}>
                      <View style={styles.featureText}>
                        <AppText style={styles.featureTitle} numberOfLines={2}>{song.title}</AppText>
                        <AppText style={styles.featureArtist} numberOfLines={1}>{song.artist || song.album}</AppText>
                      </View>
                      <View style={styles.playBadge}>
                        {player.pendingSongId === song.id
                          ? <ActivityIndicator color="#251638" />
                          : <SymbolView name={playing ? { ios: 'pause.fill', android: 'pause', web: 'pause' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={22} tintColor="#251638" />}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText accessibilityRole="header" variant="title" style={styles.shelfHeading}>
                {recent.length ? _(msg`Recently played`) : _(msg`More to explore`)}
              </AppText>
              <Pressable accessibilityRole="link" accessibilityLabel={_(msg`Browse library`)}
                onPress={() => router.push('/library')} style={styles.libraryLink}>
                <AppText tone="accent" variant="subheadline" style={{ fontWeight: '600' }}>{_(pageMessages.library)}</AppText>
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={palette.accent} size={14} />
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
              {shelf.map((song) => (
                <Pressable key={song.id} accessibilityRole="button" disabled={disabled}
                  accessibilityLabel={`${song.title}, ${song.artist ?? ''}`}
                  onPress={() => player.playSong(song.id)}
                  style={({ pressed }) => [{ width: tileWidth, opacity: pressed ? 0.7 : 1 }]}>
                  <SongArtwork coverArt={song.coverArt} size={tileWidth} radius={14} />
                  <AppText variant="headline" numberOfLines={1} style={styles.tileTitle}>{song.title}</AppText>
                  <AppText variant="subheadline" tone="secondary" numberOfLines={1}>{song.artist || song.album}</AppText>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          {player.audioUnavailable && <AppText tone="secondary" style={styles.status}>{_(msg`Update your development build to enable Navidrome playback.`)}</AppText>}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: Platform.OS === 'web' ? 164 : 24 },
  section: { marginTop: 24, marginBottom: 8, gap: 14 },
  heading: { marginHorizontal: 20, fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  sectionHeader: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  shelfHeading: { flex: 1, fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  libraryLink: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 44 },
  rail: { paddingHorizontal: 20, gap: 14 },
  feature: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#281A3A' },
  featureDetails: { minHeight: 96, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { flex: 1, gap: 3 },
  featureTitle: { color: '#FFFFFF', fontSize: 19, lineHeight: 24, fontWeight: '700' },
  featureArtist: { color: '#D6C8E8', fontSize: 14, lineHeight: 19 },
  playBadge: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#D9C1FF', alignItems: 'center', justifyContent: 'center' },
  tileTitle: { marginTop: 8 },
  emptyCard: { margin: 20, padding: 24, borderRadius: 24, gap: 16, alignItems: 'flex-start' },
  status: { margin: 20 },
});
