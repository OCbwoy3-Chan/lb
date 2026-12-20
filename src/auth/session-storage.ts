import type { MMKV } from 'react-native-mmkv';

type StoredSession = {
  did: string;
};

const sessionKey = 'session';
let storage: Promise<MMKV> | undefined;

function getStorage() {
  storage ??= import('react-native-mmkv')
    .then(({ createMMKV }) => createMMKV({ id: 'listeningbuddies.atproto' }))
    .catch((error: unknown) => {
      storage = undefined;
      throw error;
    });
  return storage;
}

// The OAuth SDK persists the tokens and DPoP key in its own MMKV store.
// Keep the active session's DID here so the SDK can restore it after a restart.
export async function getStoredSession(): Promise<StoredSession | null> {
  const mmkv = await getStorage();
  const json = mmkv.getString(sessionKey);
  if (!json) return null;

  try {
    const saved: StoredSession = JSON.parse(json);
    if (typeof saved?.did === 'string' && saved.did.startsWith('did:')) return saved;
  } catch {
    // Discard malformed session JSON so the next sign-in can start cleanly.
  }

  mmkv.remove(sessionKey);
  return null;
}

export async function setStoredSession(session: StoredSession) {
  const mmkv = await getStorage();
  mmkv.set(sessionKey, JSON.stringify(session));
}

export async function clearStoredSession() {
  const mmkv = await getStorage();
  mmkv.remove(sessionKey);
}
