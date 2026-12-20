import { useQuery } from '@tanstack/react-query';

import { useAccount } from './account-provider';
import { getOAuthClient } from './client';

type PublicProfile = {
  did: string;
  handle?: string;
  displayName?: string;
  avatar?: string;
};

export function useAccountProfile() {
  const { session } = useAccount();
  const did = session?.did;
  return useQuery({
    queryKey: ['atproto', 'profile', did],
    enabled: !!did,
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }): Promise<PublicProfile> => {
      if (!did) throw new Error('No signed-in account');
      try {
        const response = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`, { signal });
        if (!response.ok) throw new Error('Profile unavailable');
        const profile = await response.json() as PublicProfile;
        if (profile.did !== did || typeof profile.handle !== 'string') throw new Error('Invalid profile');
        return { ...profile, handle: profile.handle === 'handle.invalid' ? undefined : profile.handle };
      } catch (error) {
        if (signal.aborted) throw error;
        // Accounts outside Bluesky may only have a resolvable AT Protocol identity.
        const client = await getOAuthClient();
        const identity = await client.identityResolver.resolve(did, { signal });
        return { did, handle: identity.handle === 'handle.invalid' ? undefined : identity.handle };
      }
    },
  });
}
