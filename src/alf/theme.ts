import { createTheme as createAlfTheme, DEFAULT_PALETTE, invertPalette } from '@bsky.app/alf';
import { DarkTheme, DefaultTheme } from 'expo-router';

import { useColorScheme } from '@/hooks/use-color-scheme';

const brandPalette = {
  ...DEFAULT_PALETTE,
  primary_25: '#FAF7FF',
  primary_50: '#F3ECFF',
  primary_100: '#E9DAFF',
  primary_200: '#D8C0FF',
  primary_300: '#D0B8FF',
  primary_400: '#C3A6FF',
  primary_500: '#7543C7',
  primary_600: '#6637B2',
  primary_700: '#542C95',
  primary_800: '#422276',
  primary_900: '#311957',
  primary_950: '#24123E',
  primary_975: '#190C2D',
};

const appPalettes = {
  light: {
    background: '#FFFFFF',
    groupedBackground: '#F2F2F7',
    surface: '#FFFFFF',
    separator: '#DADAE2',
    text: '#141318',
    textSecondary: '#33323A',
    accent: '#7543C7',
    selected: '#7543C712',
  },
  dark: {
    background: '#000000',
    groupedBackground: '#000000',
    surface: '#1C1C1E',
    separator: '#38383A',
    text: '#FFFFFF',
    textSecondary: '#DDDBE2',
    accent: '#C3A6FF',
    selected: '#FFFFFF16',
  },
};

function createTheme(name: keyof typeof appPalettes) {
  const dark = name === 'dark';
  const appPalette = appPalettes[name];
  const palette = {
    ...(dark ? invertPalette(brandPalette) : brandPalette),
    contrast_0: appPalette.background,
    contrast_1000: appPalette.text,
    ...appPalette,
  };
  const theme = createAlfTheme({
    scheme: name,
    name,
    palette,
    options: { shadowOpacity: dark ? 0.4 : 0.1 },
  });
  const navigation = dark ? DarkTheme : DefaultTheme;

  return {
    ...theme,
    palette,
    atoms: {
      ...theme.atoms,
      text_secondary: { color: palette.textSecondary },
      text_accent: { color: palette.accent },
      bg_selected: { backgroundColor: palette.selected },
    },
    navigation: {
      ...navigation,
      colors: {
        ...navigation.colors,
        background: palette.background,
        text: palette.text,
        primary: palette.accent,
      },
    },
  };
}

const themes = {
  light: createTheme('light'),
  dark: createTheme('dark'),
};

export type Theme = ReturnType<typeof createTheme>;

export function useTheme() {
  return themes[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
