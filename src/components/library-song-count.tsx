import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Plural } from '@lingui/react/macro';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as MusicLibrary from 'expo-music-library';
import { ActivityIndicator, Platform, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { AppButton, AppText } from './ui';

export default function LibrarySongCount() {
  const t = useTheme();
  const { _ } = useLingui();
  const songs = useQuery({
    queryKey: ['apple-music', 'song-count'],
    queryFn: async () => {
      if (!await MusicLibrary.isAvailableAsync()) return 'unavailable' as const;
      const permission = await MusicLibrary.getPermissionsAsync();
      if (!permission.granted) return null;

      const { totalCount } = await MusicLibrary.getAssetsAsync({
        first: 1,
        availability: 'all',
        artwork: 'none',
      });
      return totalCount;
    },
    enabled: Platform.OS === 'ios',
    staleTime: 30_000,
  });
  const connect = useMutation({
    mutationFn: async () => (await MusicLibrary.requestPermissionsAsync()).granted,
    onSuccess: () => songs.refetch(),
  });

  if (Platform.OS !== 'ios' || songs.data === 'unavailable') {
    return (
      <View style={a.px_20}>
        <AppText tone="secondary">
          {Platform.OS === 'ios'
            ? _(msg`Apple Music library access requires an iOS development build.`)
            : _(msg`Apple Music library access is available in the iOS app.`)}
        </AppText>
      </View>
    );
  }

  const loading = songs.isFetching || connect.isPending;

  return (
    <View style={[a.px_20, a.gap_2]}>
      {typeof songs.data === 'number' && (
        <AppText variant="title" accessibilityLiveRegion="polite">
          <Plural value={songs.data} one="# song" other="# songs" />
        </AppText>
      )}
      {loading && <ActivityIndicator color={t.palette.accent} />}
      {(songs.isError || connect.isError) && (
        <AppText tone="secondary">{_(msg`Could not load your Apple Music library.`)}</AppText>
      )}
      {songs.data === null && connect.data === false && (
        <AppText tone="secondary">{_(msg`Allow Apple Music access in Settings to see your song count.`)}</AppText>
      )}
      {!loading && (
        <AppButton
          onPress={() => songs.data === null ? connect.mutate() : songs.refetch()}
          label={songs.data === null ? _(msg`Connect Apple Music`) : _(msg`Refresh song count`)}
        />
      )}
    </View>
  );
}
