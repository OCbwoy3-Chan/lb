import { I18nProvider } from '@lingui/react';
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';

import { useTheme } from '@/alf';
import { AccountProvider } from '@/auth/account-provider';
import { i18n } from '@/i18n';
import { ConnectionProvider } from '@/music/connection-provider';
import { PlayerProvider } from '@/music/player-provider';
import { QueryProvider } from '@/query/provider';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const theme = useTheme();

  return (
    <I18nProvider i18n={i18n} defaultComponent={Text}>
      <QueryProvider>
        <ThemeProvider value={theme.navigation}>
          <StatusBar style="auto" />
          <AccountProvider>
            <ConnectionProvider>
              <PlayerProvider>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="account" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="player" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
                </Stack>
              </PlayerProvider>
            </ConnectionProvider>
          </AccountProvider>
        </ThemeProvider>
      </QueryProvider>
    </I18nProvider>
  );
}
