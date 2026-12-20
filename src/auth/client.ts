import type { ExpoOAuthClient, OAuthClientMetadataInput } from '@atproto/oauth-client-expo';

import clientMetadata from '../../public/oauth-client-metadata.json';

let client: Promise<ExpoOAuthClient> | undefined;

export function getOAuthClient() {
  client ??= import('@atproto/oauth-client-expo')
    .then(({ ExpoOAuthClient }) => new ExpoOAuthClient({
      clientMetadata: clientMetadata as OAuthClientMetadataInput,
      handleResolver: 'https://bsky.social',
    }))
    .catch((error: unknown) => {
      client = undefined;
      throw error;
    });
  return client;
}
