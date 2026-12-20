import { Pressable, type PressableProps, StyleSheet } from 'react-native';

import { useTheme } from '@/alf';
import { AppText } from './text';

type AppButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  fullWidth?: boolean;
};

export function AppButton({ label, disabled, fullWidth, ...props }: AppButtonProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        fullWidth && styles.fullWidth,
        { backgroundColor: palette.selected, opacity: disabled ? 0.5 : pressed ? 0.65 : 1 },
      ]}
    >
      <AppText variant="headline" tone="accent" style={fullWidth && styles.center}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  fullWidth: { alignSelf: 'stretch' },
  center: { textAlign: 'center' },
});
