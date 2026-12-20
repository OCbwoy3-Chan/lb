import { StyleSheet } from 'react-native';

// System font with sizes and weights aligned to the iOS text styles.
export const typography = StyleSheet.create({
  largeTitle: { fontSize: 34, fontWeight: '700', lineHeight: 41, letterSpacing: -0.8 },
  title: { fontSize: 28, fontWeight: '700', lineHeight: 34, letterSpacing: -0.4 },
  headline: { fontSize: 17, fontWeight: '600', lineHeight: 22 },
  body: { fontSize: 17, fontWeight: '400', lineHeight: 22 },
  subheadline: { fontSize: 15, fontWeight: '400', lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
});

export type TypographyVariant = keyof typeof typography;
