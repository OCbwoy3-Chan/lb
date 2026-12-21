import { useCallback, useMemo, useRef, type PropsWithChildren } from 'react';
import { Platform, StyleSheet, View, type PointerEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { usePlayer } from '@/music/player-provider';

type Props = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  clip?: boolean;
}>;

function swipeDirection(x: number, y: number, velocity: number) {
  'worklet';
  const deliberate = Math.abs(x) >= 42 || (Math.abs(x) >= 16 && Math.abs(velocity) >= 550 && x * velocity > 0);
  return Math.abs(x) > Math.abs(y) && deliberate ? (x < 0 ? 'next' : 'previous') : null;
}

export function TrackSwipeArea({ children, style, clip = false }: Props) {
  const { song, available, busy, canSkipNext, canSkipPreviousTrack, skipNext, skipPreviousTrack } = usePlayer();
  const enabled = available && !!song && !busy && (canSkipNext || canSkipPreviousTrack);
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  const skip = useCallback((direction: 'next' | 'previous') => {
    if (!enabled) return;
    if (direction === 'next' && canSkipNext) skipNext();
    if (direction === 'previous' && canSkipPreviousTrack) skipPreviousTrack();
  }, [enabled, canSkipNext, canSkipPreviousTrack, skipNext, skipPreviousTrack]);

  const pan = useMemo(() => Gesture.Pan()
    .enabled(enabled)
    .maxPointers(1)
    .activeOffsetX([-12, 12])
    .failOffsetY([-10, 10])
    .cancelsTouchesInView(true)
    .onStart(() => {
      cancelAnimation(offset);
    })
    .onUpdate((event) => {
      if (reducedMotion) return;
      const x = event.translationX;
      const availableDirection = x < 0 ? canSkipNext : canSkipPreviousTrack;
      const limit = availableDirection ? 52 : 12;
      offset.set(Math.max(-limit, Math.min(limit, x * 0.5)));
    })
    .onEnd((event, success) => {
      const direction = swipeDirection(event.translationX, event.translationY, event.velocityX);
      if (success && direction) scheduleOnRN(skip, direction);
      offset.set(withSpring(0, { duration: 400, dampingRatio: 0.8, overshootClamping: true, reduceMotion: ReduceMotion.System }));
    }), [enabled, offset, reducedMotion, canSkipNext, canSkipPreviousTrack, skip]);

  // Web pointer capture keeps a horizontal drag attached to its target while
  // preserving native scrolling and the accessory's normal tap behavior.
  const pointer = useRef<{ id: number; x: number; y: number; time: number; active: boolean } | null>(null);

  function pointerDown(event: PointerEvent) {
    const { pointerId, clientX, clientY, isPrimary, button } = event.nativeEvent;
    if (!enabled || !isPrimary || button !== 0) return;
    pointer.current = { id: pointerId, x: clientX, y: clientY, time: Date.now(), active: false };
  }

  function pointerMove(event: PointerEvent) {
    const start = pointer.current;
    const { pointerId, clientX, clientY } = event.nativeEvent;
    if (!start || start.id !== pointerId) return;
    const x = clientX - start.x;
    const y = clientY - start.y;
    if (!start.active) {
      if (Math.abs(y) > 10 && Math.abs(y) >= Math.abs(x)) { pointer.current = null; return; }
      if (Math.abs(x) < 12 || Math.abs(x) <= Math.abs(y)) return;
      start.active = true;
      (event.currentTarget as unknown as HTMLElement).setPointerCapture?.(pointerId);
      cancelAnimation(offset);
    }
    if (!reducedMotion) {
      const limit = (x < 0 ? canSkipNext : canSkipPreviousTrack) ? 52 : 12;
      offset.set(Math.max(-limit, Math.min(limit, x * 0.5)));
    }
  }

  function resetPointer() {
    pointer.current = null;
    offset.set(withSpring(0, { duration: 400, dampingRatio: 0.8, overshootClamping: true, reduceMotion: ReduceMotion.System }));
  }

  function pointerUp(event: PointerEvent) {
    const start = pointer.current;
    const { pointerId, clientX, clientY } = event.nativeEvent;
    if (!start || start.id !== pointerId) return;
    if (start.active) {
      const x = clientX - start.x;
      const direction = swipeDirection(x, clientY - start.y, x / Math.max(0.001, (Date.now() - start.time) / 1000));
      if (direction) skip(direction);
    }
    resetPointer();
  }

  const content = <Animated.View style={[styles.content, animatedStyle]}>{children}</Animated.View>;
  if (Platform.OS === 'web') {
    return (
      <View style={[style, clip && styles.clip, styles.webGesture]}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={resetPointer}>
        {content}
      </View>
    );
  }

  return (
    <View style={[style, clip && styles.clip]}>
      <GestureDetector gesture={pan} touchAction="pan-y">
        {content}
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  content: { flexGrow: 1, minWidth: 0 },
  webGesture: { touchAction: 'pan-y', userSelect: 'none' },
});
