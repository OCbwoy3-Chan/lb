import { Text, type TextProps } from 'react-native';

import { typography, useTheme, type TypographyVariant } from '@/alf';

type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  tone?: 'primary' | 'secondary' | 'accent';
};

export function AppText({ variant = 'body', tone = 'primary', style, ...props }: AppTextProps) {
  const { palette } = useTheme();
  const colors = {
    primary: palette.text,
    secondary: palette.textSecondary,
    accent: palette.accent,
  };

  return <Text {...props} style={[typography[variant], { color: colors[tone] }, style]} />;
}
