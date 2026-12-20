import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { SymbolView } from 'expo-symbols';
import { Alert, StyleSheet, View } from 'react-native';

import { useTheme } from '@/alf';
import { useConnection } from '@/music/connection-provider';
import { normalizeServer } from '@/music/navidrome';
import { AccountRow } from './account-row';

export function NavidromeSettings() {
  const { _ } = useLingui();
  const { palette } = useTheme();
  const { connection, loading, busy, connect, disconnect } = useConnection();
  const selectTitle = _(msg`Select a Navidrome server`);

  function selectServer(defaultValue = connection?.server ?? '') {
    Alert.prompt(selectTitle, _(msg`Enter your server address, for example https://music.example.com.`), [
      { text: _(msg`Cancel`), style: 'cancel' },
      { text: _(msg`Continue`), onPress: (value) => openCredentials(value ?? '') },
    ], 'plain-text', defaultValue, 'url');
  }

  function openCredentials(address: string) {
    try {
      const server = normalizeServer(address);
      promptCredentials(server, server === connection?.server ? connection.username : '');
    } catch {
      Alert.alert(selectTitle, _(msg`Enter a valid Navidrome server URL, including http:// or https://.`), [
        { text: _(msg`Cancel`), style: 'cancel' },
        { text: _(msg`Try again`), onPress: () => selectServer(address) },
      ]);
    }
  }

  function promptCredentials(server: string, defaultUsername = '') {
    Alert.prompt(_(msg`Sign in to Navidrome`), server, [
      { text: _(msg`Cancel`), style: 'cancel' },
      {
        text: _(msg`Sign In`),
        // The native login-password prompt supplies both fields as an object.
        onPress: (value: unknown) => {
          if (value && typeof value === 'object' && 'login' in value && 'password' in value
            && typeof value.login === 'string' && typeof value.password === 'string') {
            void signIn(server, value.login, value.password);
          }
        },
      },
    ], 'login-password', defaultUsername);
  }

  async function signIn(server: string, username: string, password: string) {
    let message: string;
    if (!username.trim() || !password) {
      message = _(msg`Enter your Navidrome username and password.`);
    } else {
      try {
        await connect(server, username, password);
        return;
      } catch {
        message = _(msg`Could not connect to Navidrome. Check your server address and credentials.`);
      }
    }

    Alert.alert(_(msg`Sign in to Navidrome`), message, [
      { text: _(msg`Cancel`), style: 'cancel' },
      { text: _(msg`Change Server`), onPress: () => selectServer(server) },
      { text: _(msg`Try again`), onPress: () => promptCredentials(server, username) },
    ]);
  }

  async function signOut() {
    try {
      await disconnect();
    } catch {
      Alert.alert('Navidrome', _(msg`Could not disconnect from Navidrome. Try again.`));
    }
  }

  function openServer() {
    if (!connection) return selectServer();
    Alert.alert('Navidrome', `${connection.username}\n${connection.server}`, [
      { text: _(msg`Cancel`), style: 'cancel' },
      { text: _(msg`Change Server`), onPress: () => selectServer() },
      { text: _(msg`Disconnect`), style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <View style={styles.section}>
      <AccountRow
        icon={(
          <View style={[styles.icon, { backgroundColor: palette.selected }]}>
            <SymbolView name={{ ios: 'server.rack' }} size={26} tintColor={palette.accent} />
          </View>
        )}
        title={connection ? 'Navidrome' : selectTitle}
        subtitle={connection ? `${connection.username} · ${connection.server}` : undefined}
        busy={busy || loading}
        onPress={openServer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24 },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
