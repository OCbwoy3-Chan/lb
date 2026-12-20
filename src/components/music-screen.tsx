import { useLingui } from '@lingui/react';
import type { MessageDescriptor } from '@lingui/core';
import type { PropsWithChildren } from 'react';
import { ScrollView, View } from 'react-native';

import { atoms as a, useTheme } from '@/alf';
import { AccountButton } from './account-button';
import { AppText } from './ui';

export default function MusicScreen({ title, children }: PropsWithChildren<{ title: MessageDescriptor }>) {
  const t = useTheme();

  return (
    <ScrollView
      style={[a.flex_1, t.atoms.bg]}
      contentInsetAdjustmentBehavior="automatic"
    >
      <MusicScreenHeader title={title} />
      {children}
    </ScrollView>
  );
}

export function MusicScreenHeader({ title }: { title: MessageDescriptor }) {
  const { _ } = useLingui();

  return (
    <View style={[a.px_20, a.pt_16, a.pb_12, a.flex_row, a.items_center, a.justify_between, a.gap_2]}>
      <AppText accessibilityRole="header" variant="largeTitle" style={a.flex_1}>
        {_(title)}
      </AppText>
      <AccountButton />
    </View>
  );
}
