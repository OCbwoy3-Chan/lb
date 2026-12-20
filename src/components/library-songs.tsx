import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Plural } from '@lingui/react/macro';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { pageMessages } from '@/i18n/messages';
import { useConnection } from '@/music/connection-provider';
import { usePlayer } from '@/music/player-provider';
import { useSongs } from '@/music/use-songs';
import { MusicScreenHeader } from './music-screen';
import { SongArtwork } from './song-artwork';
import { AppButton, AppText } from './ui';

export default function LibrarySongs() {
  const t = useTheme();
  const { _ } = useLingui();
  const { connection, loading } = useConnection();
  const player = usePlayer();
  const { query: songs, items } = useSongs();

  function renderStatus() {
    if (loading || (connection && songs.isPending)) return <ActivityIndicator color={t.palette.accent} />;
    if (!connection) {
      return (
        <>
          <AppText tone="secondary">{_(msg`Connect Navidrome to browse and play songs from your library.`)}</AppText>
          <AppButton
            label={_(msg`Connect Navidrome`)}
            onPress={() => router.push('/account')}
          />
        </>
      );
    }

    return (
      <>
        {songs.data && <AppText variant="title" accessibilityLiveRegion="polite">
          {songs.hasNextPage ? <Plural value={items.length} one="# song loaded" other="# songs loaded" /> : <Plural value={items.length} one="# song" other="# songs" />}
        </AppText>}
        {player.failed && <AppText tone="secondary">{_(msg`Could not play this song. Check your Navidrome connection and try again.`)}</AppText>}
        {player.audioUnavailable && <AppText tone="secondary">{_(msg`Update your development build to enable Navidrome playback.`)}</AppText>}
        {songs.isError && !songs.isFetchNextPageError && (
          <>
            <AppText tone="secondary">{_(msg`Could not load your Navidrome library.`)}</AppText>
            <AppButton label={_(msg`Try again`)} onPress={() => void songs.refetch()} />
          </>
        )}
        {songs.isSuccess && items.length === 0 && <AppText tone="secondary">{_(msg`Your music library is empty.`)}</AppText>}
      </>
    );
  }

  return (
    <FlatList
      style={[a.flex_1, t.atoms.bg]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.list}
      data={connection ? items : []}
      keyExtractor={(item) => item.id}
      initialNumToRender={12}
      maxToRenderPerBatch={8}
      windowSize={5}
      refreshing={!!connection && songs.isRefetching}
      onRefresh={connection ? () => void songs.refetch() : undefined}
      onEndReached={() => {
        if (songs.hasNextPage && !songs.isFetching && !songs.isFetchNextPageError) void songs.fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={(
        <>
          <MusicScreenHeader title={pageMessages.library} />
          <View style={[a.px_20, styles.status]}>{renderStatus()}</View>
        </>
      )}
      ListFooterComponent={songs.isFetchingNextPage ? <ActivityIndicator color={t.palette.accent} /> : songs.isFetchNextPageError ? (
        <View style={[a.px_20, styles.status]}>
          <AppText tone="secondary">{_(msg`Could not load more songs.`)}</AppText>
          <AppButton label={_(msg`Try again`)} onPress={() => void songs.fetchNextPage()} />
        </View>
      ) : undefined}
      renderItem={({ item }) => {
        const selected = player.song?.id === item.id;
        const playing = selected && player.song?.isPlaying;
        const pending = player.pendingSongId === item.id;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.artist ? `${item.title}, ${item.artist}` : item.title}
            accessibilityHint={playing ? _(msg`Pause`) : _(msg`Play`)}
            accessibilityState={{ selected, disabled: !player.available || player.busy, busy: pending }}
            disabled={!player.available || player.busy}
            onPress={() => player.playSong(item.id)}
            style={({ pressed }) => [a.px_20, styles.song, pressed && t.atoms.bg_selected]}
          >
            <SongArtwork coverArt={item.coverArt} />
            <View style={[a.flex_1, styles.details, { borderBottomColor: t.palette.separator }]}>
              <View style={a.flex_1}>
                <AppText numberOfLines={1} variant="body" tone={selected ? 'accent' : 'primary'}>{item.title}</AppText>
                <AppText numberOfLines={1} variant="subheadline" tone="secondary">{item.artist}</AppText>
              </View>
              {pending ? <ActivityIndicator color={t.palette.accent} /> : (
                <SymbolView name={playing ? { ios: 'pause.fill', android: 'pause', web: 'pause' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={18} tintColor={selected ? t.palette.accent : t.palette.textSecondary} />
              )}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: Platform.OS === 'web' ? 156 : 12 },
  status: { gap: 12, paddingBottom: 16 },
  song: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 },
  details: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
