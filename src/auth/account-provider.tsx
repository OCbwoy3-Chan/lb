import type { OAuthSession } from '@atproto/oauth-client-expo';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';

import { getOAuthClient } from './client';
import { clearStoredSession, getStoredSession, setStoredSession } from './session-storage';

type AccountError = 'restore' | 'signIn' | 'signOut' | null;
type AccountStatus = 'restoring' | 'signingIn' | 'signingOut' | 'idle';

type AccountContextValue = {
  did: string | null;
  session: OAuthSession | null;
  status: AccountStatus;
  error: AccountError;
  signIn: (handle: string) => Promise<void>;
  signOut: () => Promise<void>;
  restore: () => Promise<void>;
};

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: PropsWithChildren) {
  const [did, setDid] = useState<string | null>(null);
  const [session, setSession] = useState<OAuthSession | null>(null);
  const [status, setStatus] = useState<AccountStatus>('restoring');
  const [error, setError] = useState<AccountError>(null);
  const operation = useRef(false);

  const restore = useCallback(async () => {
    if (operation.current) return;
    operation.current = true;
    setStatus('restoring');
    setError(null);
    try {
      const savedDid = (await getStoredSession())?.did ?? null;
      setDid(savedDid);
      if (savedDid) {
        const client = await getOAuthClient();
        setSession(await client.restore(savedDid));
      }
    } catch {
      setError('restore');
    } finally {
      operation.current = false;
      setStatus('idle');
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(restore); }, [restore]);

  async function signIn(handle: string) {
    const normalizedHandle = handle.trim().replace(/^@+/, '').trim();
    if (operation.current || did || !normalizedHandle) return;
    operation.current = true;
    setStatus('signingIn');
    setError(null);
    try {
      const client = await getOAuthClient();
      const nextSession = await client.signIn(normalizedHandle, { scope: 'atproto' });
      try {
        await setStoredSession({ did: nextSession.did });
      } catch (storageError) {
        await client.revoke(nextSession.did).catch(() => undefined);
        throw storageError;
      }
      setSession(nextSession);
      setDid(nextSession.did);
    } catch (signInError) {
      if (!(signInError instanceof Error && signInError.message.startsWith('Authentication cancelled:'))) {
        setError('signIn');
      }
    } finally {
      operation.current = false;
      setStatus('idle');
    }
  }

  async function signOut() {
    if (operation.current || !did) return;
    operation.current = true;
    setStatus('signingOut');
    setError(null);
    try {
      await getOAuthClient().then((client) => client.revoke(did)).catch(() => undefined);
      await clearStoredSession();
      setSession(null);
      setDid(null);
    } catch {
      setError('signOut');
    } finally {
      operation.current = false;
      setStatus('idle');
    }
  }

  return (
    <AccountContext.Provider value={{ did, session, status, error, signIn, signOut, restore }}>
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error('useAccount requires AccountProvider');
  return account;
}
