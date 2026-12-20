import { useLingui } from '@lingui/react';
import type { MessageDescriptor } from '@lingui/core';
import type { PropsWithChildren } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { atoms as a, useTheme } from '@/alf';

export default function MusicScreen({ title, children }: PropsWithChildren<{ title: MessageDescriptor }>) {
  const t = useTheme();
  const { _ } = useLingui();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[a.flex_1, t.atoms.bg]}>
      <View style={[a.px_20, a.pt_16, a.pb_12]}>
        <Text accessibilityRole="header" style={[a.text_screen_title, a.font_bold, t.atoms.text]}>
          {_(title)}
        </Text>
      </View>
      {children}
    </SafeAreaView>
  );
}
