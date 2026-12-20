import { I18nProvider } from '@lingui/react';
import { ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';

import { useTheme } from '@/alf';
import AppTabs from '@/components/app-tabs';
import { i18n } from '@/i18n';
import { QueryProvider } from '@/query/provider';

export default function RootLayout() {
  const theme = useTheme();

  return (
    <I18nProvider i18n={i18n} defaultComponent={Text}>
      <QueryProvider>
        <ThemeProvider value={theme.navigation}>
          <StatusBar style="auto" />
          <AppTabs />
        </ThemeProvider>
      </QueryProvider>
    </I18nProvider>
  );
}
