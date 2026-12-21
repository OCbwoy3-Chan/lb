import { useCallback, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions, type PointerEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type Props = PropsWithChildren<{
  onDismiss: () => void;
  headerOnly: boolean;
  headerHeight: number;
}>;

type DragPointer = {
  id: number;
  x: number;
  y: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  active: boolean;
};

const activationDistance = 10;

export function PlayerDismissGesture({ children, onDismiss, headerOnly, headerHeight }: Props) {
  const { height: windowHeight } = useWindowDimensions();
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const height = Math.max(1, measuredHeight || windowHeight);
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const startOffset = useSharedValue(0);

  const begin = useCallback(() => {
    'worklet';
    cancelAnimation(offset);
    startOffset.set(offset.get());
  }, [offset, startOffset]);

  const update = useCallback((translation: number) => {
    'worklet';
    offset.set(Math.max(0, Math.min(height, startOffset.get() + translation)));
  }, [height, offset, startOffset]);

  const settle = useCallback((velocity: number, success: boolean) => {
    'worklet';
    // Project the release using the same deceleration rate as a normal iOS scroll.
    const projected = offset.get() + (velocity / 1000) * 0.998 / (1 - 0.998);
    const dismiss = success && offset.get() > 0 && projected >= height / 2;
    offset.set(withSpring(dismiss ? height : 0, {
      duration: dismiss ? 300 : 400,
      dampingRatio: 0.8,
      velocity: success ? velocity : 0,
      overshootClamping: true,
      reduceMotion: ReduceMotion.System,
    }, (finished) => {
      if (finished && dismiss) scheduleOnRN(onDismiss);
    }));
  }, [height, offset, onDismiss]);

  const pan = useMemo(() => Gesture.Pan()
    .maxPointers(1)
    .activeOffsetY([-activationDistance, activationDistance])
    .failOffsetX([-activationDistance, activationDistance])
    .cancelsTouchesInView(true)
    .onTouchesDown((event, manager) => {
      // Reserve vertical scrolling inside the queue and on smaller screens.
      if (headerOnly && event.changedTouches[0]) {
        const top = reducedMotion ? 0 : offset.get();
        const y = event.changedTouches[0].y;
        if (y < top || y > top + headerHeight) manager.fail();
      }
    })
    .onStart(begin)
    .onUpdate(({ translationY }) => update(translationY))
    .onEnd(({ translationY, velocityY }, success) => {
      if (success) update(translationY);
      settle(velocityY, success);
    }),
  [begin, headerHeight, headerOnly, offset, reducedMotion, settle, update]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reducedMotion ? 0 : offset.get() }],
    opacity: reducedMotion ? 1 - offset.get() / height : 1,
  }));

  // Use pointer capture on web, matching the existing horizontal track gesture.
  const pointer = useRef<DragPointer | null>(null);

  function pointerDown(event: PointerEvent) {
    const { pointerId, clientX, clientY, isPrimary, button } = event.nativeEvent;
    if (!isPrimary || button !== 0) return;
    const root = event.currentTarget as unknown as HTMLElement;
    const y = clientY - root.getBoundingClientRect().top;
    const top = reducedMotion ? 0 : offset.get();
    if (headerOnly && (y < top || y > top + headerHeight)) return;
    pointer.current = { id: pointerId, x: clientX, y: clientY, lastY: clientY, lastTime: event.timeStamp, velocity: 0, active: false };
  }

  function pointerMove(event: PointerEvent) {
    const drag = pointer.current;
    const { pointerId, clientX, clientY } = event.nativeEvent;
    if (!drag || drag.id !== pointerId) return;
    const x = clientX - drag.x;
    const y = clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(x) >= activationDistance && Math.abs(x) >= Math.abs(y)) {
        pointer.current = null;
        return;
      }
      if (Math.abs(y) < activationDistance) return;
      drag.active = true;
      (event.currentTarget as unknown as HTMLElement).setPointerCapture?.(pointerId);
      begin();
    }
    const now = event.timeStamp;
    drag.velocity = (clientY - drag.lastY) / Math.max(0.001, (now - drag.lastTime) / 1000);
    drag.lastY = clientY;
    drag.lastTime = now;
    update(y);
  }

  function finishPointer(event: PointerEvent, success: boolean) {
    const drag = pointer.current;
    if (!drag || drag.id !== event.nativeEvent.pointerId) return;
    pointer.current = null;
    if (!drag.active) return;
    if (success) update(event.nativeEvent.clientY - drag.y);
    const velocity = event.timeStamp - drag.lastTime < 100 ? drag.velocity : 0;
    settle(velocity, success);
  }

  const content = (
    <View collapsable={false} style={[styles.root, Platform.OS === 'web' && !headerOnly && styles.webDrag]}
      onLayout={({ nativeEvent }) => setMeasuredHeight(nativeEvent.layout.height)}
      onPointerDown={Platform.OS === 'web' ? pointerDown : undefined}
      onPointerMove={Platform.OS === 'web' ? pointerMove : undefined}
      onPointerUp={Platform.OS === 'web' ? (event) => finishPointer(event, true) : undefined}
      onPointerCancel={Platform.OS === 'web' ? (event) => finishPointer(event, false) : undefined}>
      <Animated.View style={[styles.surface, animatedStyle]}>{children}</Animated.View>
    </View>
  );

  return Platform.OS === 'web' ? content : <GestureDetector gesture={pan}>{content}</GestureDetector>;
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  surface: { flex: 1 },
  webDrag: { touchAction: 'none' },
});
