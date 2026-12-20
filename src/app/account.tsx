import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { ActivityIndicator, Alert, PlatformColor, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/alf';
import appIcon from '@/assets/images/icon.png';
import { useAccount } from '@/auth/account-provider';
import { useAccountProfile } from '@/auth/profile';
import { AccountAvatar } from '@/components/account-avatar';
import { AppText } from '@/components/ui';
import { Trans } from '@lingui/react/macro';

export default function AccountScreen() {
  const { _ } = useLingui();
  const { palette } = useTheme();
  const { did, session, status, error, signIn, signOut, restore } = useAccount();
  const { data: profile } = useAccountProfile();
  const busy = status !== 'idle';
  const title = profile?.displayName || profile?.handle || (did ? _(msg`AT Protocol account`) : _(msg`Not logged in`));
  const subtitle = profile?.handle ? `@${profile.handle}` : did ?? _(msg`Tap to sign in with AT Protocol`);

  useEffect(() => {
    if (!error) return;
    const message = error === 'restore' ? _(msg`Could not restore your saved session. Try again.`)
      : error === 'signIn' ? _(msg`Could not sign in. Check your handle and try again.`)
      : _(msg`Could not sign out. Try again.`);
    Alert.alert(_(msg`Account`), message);
  }, [error, _]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  function openAccount() {
    if (busy) return;
    if (did) {
      if (!session) {
        void restore();
        return;
      }
      Alert.alert(title, profile?.handle ? `@${profile.handle}\n${did}` : did);
      return;
    }

    Alert.prompt(
      _(msg`Sign in with AT Protocol`),
      _(msg`Enter your handle, for example kris.kralsei.stream.`),
      [
        { text: _(msg`Cancel`), style: 'cancel' },
        {
          text: _(msg`Sign In`),
          style: 'default',
          onPress: (value) => {
            const handle = (value ?? '').trim().replace(/^@+/, '').trim();
            if (handle) void signIn(handle);
          },
        },
      ],
      'plain-text',
      '',
      'url',
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={[styles.screen, { backgroundColor: palette.groupedBackground }]}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <Image source={appIcon} style={styles.appIcon} contentFit="cover" />
            <AppText accessibilityRole="header" variant="headline" style={styles.title}>
              <Trans>
                i hate react native
              </Trans>
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={_(msg`Close account`)}
            onPress={close}
            style={({ pressed }) => [styles.close, { backgroundColor: palette.surface, opacity: pressed ? 0.7 : 1 }]}
          >
            <SymbolView name={{ ios: 'xmark' }} size={18} weight="semibold" tintColor={palette.text} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={[styles.card, { backgroundColor: palette.surface }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: busy, busy }}
              disabled={busy}
              onPress={openAccount}
              style={({ pressed }) => [styles.accountRow, pressed && styles.pressed]}
            >
              <AccountAvatar size={56} />
              <View style={styles.accountText}>
                <AppText variant="headline" numberOfLines={2} style={styles.accountTitle}>{title}</AppText>
                <AppText variant="subheadline" numberOfLines={2} style={styles.mutedText}>{subtitle}</AppText>
              </View>
              {busy ? (
                <ActivityIndicator color={palette.accent} />
              ) : (
                <SymbolView name={{ ios: 'chevron.forward' }} size={15} weight="semibold" tintColor="#C7C7CC" />
              )}
            </Pressable>
          </View>
          <AppText variant="caption" style={[styles.footer, styles.mutedText]}>
            {_(msg`Sign in using the account you already have on the AT Protocol network.`)}
          </AppText>

          {did && (
            <View style={[styles.card, styles.signOutCard, { backgroundColor: palette.surface }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => void signOut()}
                style={({ pressed }) => [styles.signOutRow, pressed && styles.pressed]}
              >
                <AppText variant="body" style={{ color: PlatformColor('systemRed') }}>{_(msg`Sign Out`)}</AppText>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 },
  headerTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  appIcon: { width: 28, height: 28, borderRadius: 14 },
  title: { flexShrink: 1, fontSize: 20, lineHeight: 25, fontWeight: '700' },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  content: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 24 },
  card: { borderRadius: 24, overflow: 'hidden' },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
  accountText: { flex: 1, minWidth: 0, gap: 3 },
  accountTitle: { fontWeight: '700' },
  mutedText: { color: PlatformColor('secondaryLabel') },
  footer: { paddingHorizontal: 16, paddingTop: 8, lineHeight: 17 },
  signOutCard: { marginTop: 24 },
  signOutRow: { paddingHorizontal: 16, paddingVertical: 16, minHeight: 50, justifyContent: 'center' },
  pressed: { opacity: 0.55 },
});
