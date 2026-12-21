import type { PropsWithChildren } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { SongArtwork } from './song-artwork';

export function PlayerArtwork({ coverArt, size, playing }: { coverArt?: string; size: number; playing: boolean }) {
  const artwork = <SongArtwork coverArt={coverArt} size={size} radius={12} animated />;
  if (Platform.OS === 'web') {
    return (
      <View nativeID="player-artwork" style={[styles.frame, { transform: [{ scale: playing ? 1 : 0.94 }] }]}>
        {artwork}
      </View>
    );
  }
  return <NativeArtworkMotion playing={playing}>{artwork}</NativeArtworkMotion>;
}

function NativeArtworkMotion({ playing, children }: PropsWithChildren<{ playing: boolean }>) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(playing ? 1 : 0.94, { duration: 250, reduceMotion: ReduceMotion.System }) }],
  }), [playing]);

  return <Animated.View style={[styles.frame, animatedStyle]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  frame: { borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
});
