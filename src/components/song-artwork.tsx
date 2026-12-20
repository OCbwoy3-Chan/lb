import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { useConnection } from '@/music/connection-provider';
import { getArtworkUrl } from '@/music/navidrome';

export function SongArtwork({ coverArt, size = 48, radius = 8 }: { coverArt?: string; size?: number; radius?: number }) {
  const t = useTheme();
  const { connection } = useConnection();
  const requestedSize = size > 200 ? 800 : size > 100 ? 400 : 200;
  const artwork = connection && coverArt ? getArtworkUrl(connection, coverArt, requestedSize) : undefined;

  return (
    <View style={[a.items_center, a.justify_center, t.atoms.bg_selected, styles.artwork, { width: size, height: size, borderRadius: radius }]}>
      <SymbolView name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }} size={size * 0.43} tintColor={t.palette.accent} />
      {artwork && (
        <Image
          source={{ uri: artwork }}
          cachePolicy="memory"
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          recyclingKey={artwork}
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
