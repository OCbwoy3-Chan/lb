import { requireOptionalNativeModule } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { getAmbientColors, neutralAmbient, type AmbientColors } from '@/music/artwork-colors';
import { useConnection } from '@/music/connection-provider';
import { getArtworkUrl } from '@/music/navidrome';

const fadeIn = FadeIn.duration(320).reduceMotion(ReduceMotion.System);
const fadeOut = FadeOut.duration(320).reduceMotion(ReduceMotion.System);
const gradientStart = { x: 0.05, y: 0 };
const gradientEnd = { x: 0.85, y: 1 };
const gradientAvailable = Platform.OS === 'web' || !!requireOptionalNativeModule('ExpoLinearGradient');

function AmbientGradient({ colors }: { colors: AmbientColors }) {
  if (gradientAvailable) {
    return <LinearGradient colors={colors} start={gradientStart} end={gradientEnd} style={StyleSheet.absoluteFill} />;
  }
  // Older development clients may lack the Expo view manager. RN's view can draw the gradient itself.
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[1], backgroundImage: `linear-gradient(155deg, ${colors.join(', ')})` }]} />;
}

export function PlayerAmbientBackground({ coverArt }: { coverArt?: string }) {
  const { connection } = useConnection();
  const uri = connection && coverArt ? getArtworkUrl(connection, coverArt, 100) : undefined;
  const [palette, setPalette] = useState<{ current: AmbientColors; previous: AmbientColors }>({
    current: neutralAmbient, previous: neutralAmbient,
  });

  useEffect(() => {
    let active = true;
    void (uri ? getAmbientColors(uri) : Promise.resolve(neutralAmbient)).then((next) => {
      if (active) setPalette((old) => old.current.join('|') === next.join('|') ? old : { current: next, previous: old.current });
    });
    return () => { active = false; };
  }, [uri]);

  const key = palette.current.join('|');
  const gradient = <AmbientGradient colors={palette.current} />;

  return (
    <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
      <AmbientGradient colors={palette.previous} />
      {Platform.OS === 'web' ? (
        <View key={key} nativeID="player-ambient-layer" style={StyleSheet.absoluteFill}>{gradient}</View>
      ) : (
        <Animated.View key={key} style={StyleSheet.absoluteFill} entering={fadeIn} exiting={fadeOut}>
          {gradient}
        </Animated.View>
      )}
    </View>
  );
}
