import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as MusicLibrary from 'expo-music-library';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';

export function SongArtwork({ id, hasArtwork, size = 48 }: { id?: string; hasArtwork?: boolean; size?: number }) {
  const t = useTheme();
  // The library returns custom artwork URIs. Resolve only mounted rows to actual image data.
  const artwork = useQuery({
    queryKey: ['apple-music', 'artwork', id],
    queryFn: async () => (await MusicLibrary.getAssetByIdAsync(id!)).artwork || null,
    enabled: !!id && !!hasArtwork,
    staleTime: 10 * 60_000,
    retry: false,
  });

  return (
    <View style={[a.items_center, a.justify_center, t.atoms.bg_selected, styles.artwork, { width: size, height: size }]}>
      <SymbolView name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }} size={size * 0.43} tintColor={t.palette.accent} />
      {hasArtwork && artwork.data && (
        <Image
          source={{ uri: `data:image/jpeg;base64,${artwork.data}` }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          recyclingKey={id}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  artwork: { borderRadius: 8, overflow: 'hidden' },
});
