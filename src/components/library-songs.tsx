import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Plural } from '@lingui/react/macro';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as MusicLibrary from 'expo-music-library';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { pageMessages } from '@/i18n/messages';
import { appleMusicPlayer, musicPermissionKey, useMusicPermission } from '@/music/apple-music';
import { usePlayer } from '@/music/player-provider';
import { MusicScreenHeader } from './music-screen';
import { SongArtwork } from './song-artwork';
import { AppButton, AppText } from './ui';

const songsKey = ['apple-music', 'songs'] as const;

export default function LibrarySongs() {
  const t = useTheme();
  const { _ } = useLingui();
  const client = useQueryClient();
  const permission = useMusicPermission();
  const granted = permission.data?.granted === true;
  const player = usePlayer();

  const connect = useMutation({
    mutationFn: () => MusicLibrary.requestPermissionsAsync(),
    onSuccess: (result) => client.setQueryData(musicPermissionKey, result),
  });

  const songs = useInfiniteQuery({
    queryKey: songsKey,
    queryFn: ({ pageParam }) => MusicLibrary.getAssetsAsync({
      first: 50,
      after: pageParam,
      sortBy: ['title', true],
      availability: 'all',
      artwork: 'uri',
    }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasNextPage ? lastPage.endCursor : undefined,
    enabled: granted,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!granted) return;
    const subscription = MusicLibrary.addChangeListener(() => {
      void client.invalidateQueries({ queryKey: songsKey });
    });
    return () => subscription.remove();
  }, [granted, client]);

  const items = useMemo(() => {
    if (!granted) return [];
    const uniqueSongs = new Map<string, MusicLibrary.Asset>();
    for (const page of songs.data?.pages ?? []) {
      for (const song of page.assets) uniqueSongs.set(song.id, song);
    }
    return Array.from(uniqueSongs.values());
  }, [granted, songs.data]);
  const songCount = songs.data?.pages[0]?.totalCount ?? 0;
  const initialLoading = (Platform.OS === 'ios' && permission.isPending) || connect.isPending || (granted && songs.isPending);

  function renderStatus() {
    if (Platform.OS !== 'ios') {
      return <AppText tone="secondary">{_(msg`Apple Music library access is available in the iOS app.`)}</AppText>;
    }
    if (initialLoading) return <ActivityIndicator color={t.palette.accent} />;
    if (permission.isError || connect.isError) {
      return (
        <>
          <AppText tone="secondary">{_(msg`Could not load your Apple Music library.`)}</AppText>
          <AppButton label={_(msg`Try again`)} onPress={() => { connect.reset(); void permission.refetch(); }} />
        </>
      );
    }
    if (permission.data === null) {
      return <AppText tone="secondary">{_(msg`Apple Music library access requires an iOS development build.`)}</AppText>;
    }
    if (!granted) {
      const canAskAgain = permission.data?.canAskAgain !== false;
      return (
        <>
          <AppText tone="secondary">{_(msg`Connect Apple Music to browse and play songs from your library.`)}</AppText>
          <AppButton
            label={canAskAgain ? _(msg`Connect Apple Music`) : _(msg`Open Settings`)}
            onPress={() => canAskAgain ? connect.mutate() : void Linking.openSettings()}
          />
        </>
      );
    }

    return (
      <>
        <AppText variant="title" accessibilityLiveRegion="polite">
          <Plural value={songCount} one="# song" other="# songs" />
        </AppText>
        {!appleMusicPlayer && <AppText tone="secondary">{_(msg`Update your iOS development build to enable playback.`)}</AppText>}
        {songs.isError && !songs.isFetchNextPageError && (
          <>
            <AppText tone="secondary">{_(msg`Could not load your Apple Music library.`)}</AppText>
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
      data={items}
      keyExtractor={(item) => item.id}
      initialNumToRender={12}
      maxToRenderPerBatch={8}
      windowSize={5}
      refreshing={granted && songs.isRefetching}
      onRefresh={granted ? () => void songs.refetch() : undefined}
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
            accessibilityLabel={`${item.title}, ${item.artist}`}
            accessibilityHint={playing ? _(msg`Pause`) : _(msg`Play`)}
            accessibilityState={{ selected, disabled: !player.available || player.busy, busy: pending }}
            disabled={!player.available || player.busy}
            onPress={() => player.playSong(item.id)}
            style={({ pressed }) => [a.px_20, styles.song, pressed && t.atoms.bg_selected]}
          >
            <SongArtwork id={item.id} hasArtwork={!!item.artworkUri} />
            <View style={[a.flex_1, styles.details, { borderBottomColor: t.palette.separator }]}>
              <View style={a.flex_1}>
                <AppText numberOfLines={1} variant="body" tone={selected ? 'accent' : 'primary'}>{item.title}</AppText>
                <AppText numberOfLines={1} variant="subheadline" tone="secondary">{item.artist}</AppText>
              </View>
              {pending ? <ActivityIndicator color={t.palette.accent} /> : (
                <SymbolView name={playing ? { ios: 'pause.fill' } : { ios: 'play.fill' }} size={18} tintColor={selected ? t.palette.accent : t.palette.textSecondary} />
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
