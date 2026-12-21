import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { useConnection } from '@/music/connection-provider';
import { getArtworkUrl } from '@/music/navidrome';

export function SongArtwork({ coverArt, size = 48, radius = 8, animated = false }: { coverArt?: string; size?: number; radius?: number; animated?: boolean }) {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const [failedArtwork, setFailedArtwork] = useState<string>();
  const { connection } = useConnection();
  const requestedSize = size > 200 ? 800 : size > 100 ? 400 : 200;
  const artwork = connection && coverArt ? getArtworkUrl(connection, coverArt, requestedSize) : undefined;

  return (
    <View style={[a.items_center, a.justify_center, animated ? styles.playerPlaceholder : t.atoms.bg_selected, styles.artwork, { width: size, height: size, borderRadius: radius }]}>
      <SymbolView name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }} size={size * (animated ? 0.30 : 0.43)} tintColor={animated ? '#C3A6FF' : t.palette.accent} />
      {artwork && (
        <Image
          source={{ uri: artwork }}
          cachePolicy={animated ? 'memory-disk' : 'memory'}
          transition={animated && !reduceMotion ? 220 : 0}
          onError={() => setFailedArtwork(artwork)}
          onLoad={() => setFailedArtwork(undefined)}
          style={[StyleSheet.absoluteFill, failedArtwork === artwork && styles.hidden]}
          contentFit="cover"
          recyclingKey={animated ? undefined : artwork}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  playerPlaceholder: { backgroundColor: '#302B39' },
  artwork: { borderRadius: 8, overflow: 'hidden' },
});
