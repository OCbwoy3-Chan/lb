import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { router } from 'expo-router';

import { AccountAvatar } from './account-avatar';
import { GlassIconButton } from './ui';

export function AccountButton() {
  const { _ } = useLingui();
  return (
    <GlassIconButton
      accessibilityLabel={_(msg`Open account`)}
      onPress={() => router.push('/account')}
    >
      <AccountAvatar size={32} transparent />
    </GlassIconButton>
  );
}
