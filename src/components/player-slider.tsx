import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

type Props = {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
};

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function PlayerSlider({ label, value, disabled, onChange }: Props) {
  const width = useRef(1);
  const origin = useRef(0);
  const [draft, setDraft] = useState<number | null>(null);
  const fraction = clamp(draft ?? value);

  function fractionAt(event: GestureResponderEvent) {
    return clamp((event.nativeEvent.pageX - origin.current) / width.current);
  }

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (disabled) return;
        if (event.nativeEvent.actionName === 'increment') onChange(clamp(value + 0.05));
        if (event.nativeEvent.actionName === 'decrement') onChange(clamp(value - 0.05));
      }}
      onLayout={(event) => { width.current = Math.max(1, event.nativeEvent.layout.width); }}
      onStartShouldSetResponder={() => !disabled}
      onResponderGrant={(event) => {
        origin.current = event.nativeEvent.pageX - event.nativeEvent.locationX;
        setDraft(fractionAt(event));
      }}
      onResponderMove={(event) => setDraft(fractionAt(event))}
      onResponderRelease={(event) => {
        setDraft(null);
        if (!disabled) onChange(fractionAt(event));
      }}
      onResponderTerminate={() => setDraft(null)}
      style={[styles.touchArea, disabled && { opacity: 0.45 }]}
    >
      <View pointerEvents="none" style={styles.track}>
        <View style={[styles.fill, { width: `${fraction * 100}%` }]} />
        <View style={[styles.thumb, { left: `${fraction * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: { minHeight: 40, flexGrow: 1, justifyContent: 'center', paddingHorizontal: 0 },
  track: { height: 6, backgroundColor: '#594B69', borderRadius: 3 },
  fill: { height: 6, backgroundColor: '#D5B8FF', borderRadius: 3 },
  thumb: { position: 'absolute', top: -4, marginLeft: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: '#E8D8FF' },
});
