import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Plural } from '@lingui/react/macro';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as MusicLibrary from 'expo-music-library';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';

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
        <Text style={t.atoms.text_secondary}>
          {Platform.OS === 'ios'
            ? _(msg`Apple Music library access requires an iOS development build.`)
            : _(msg`Apple Music library access is available in the iOS app.`)}
        </Text>
      </View>
    );
  }

  const loading = songs.isFetching || connect.isPending;

  return (
    <View style={[a.px_20, a.gap_2]}>
      {typeof songs.data === 'number' && (
        <Text style={[a.text_screen_title, a.font_bold, t.atoms.text]} accessibilityLiveRegion="polite">
          <Plural value={songs.data} one="# song" other="# songs" />
        </Text>
      )}
      {loading && <ActivityIndicator color={t.palette.accent} />}
      {(songs.isError || connect.isError) && (
        <Text style={t.atoms.text_secondary}>{_(msg`Could not load your Apple Music library.`)}</Text>
      )}
      {songs.data === null && connect.data === false && (
        <Text style={t.atoms.text_secondary}>{_(msg`Allow Apple Music access in Settings to see your song count.`)}</Text>
      )}
      {!loading && (
        <Pressable
          accessibilityRole="button"
          onPress={() => songs.data === null ? connect.mutate() : songs.refetch()}
          style={[a.pt_16, a.pb_12]}
        >
          <Text style={[a.font_semibold, t.atoms.text_accent]}>
            {songs.data === null ? _(msg`Connect Apple Music`) : _(msg`Refresh song count`)}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
