import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import type { MMKV } from 'react-native-mmkv';

import { connectToNavidrome, createConnection, type NavidromeConnection } from './navidrome';

type ConnectionContextValue = {
  connection: NavidromeConnection | null;
  loading: boolean;
  busy: boolean;
  connect: (server: string, username: string, password: string) => Promise<void>;
  disconnect: () => Promise<void>;
};

const ConnectionContext = createContext<ConnectionContextValue | null>(null);
const storageKey = 'connection';
let storage: Promise<MMKV> | undefined;

function getStorage() {
  storage ??= import('react-native-mmkv')
    .then(({ createMMKV }) => createMMKV({ id: 'listeningbuddies.navidrome' }))
    .catch((error: unknown) => {
      storage = undefined;
      throw error;
    });
  return storage;
}

export function ConnectionProvider({ children }: PropsWithChildren) {
  const client = useQueryClient();
  const [connection, setConnection] = useState<NavidromeConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const operation = useRef(false);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        // Keep replayable credentials in memory for the current web session.
        if (Platform.OS === 'web') return;
        const mmkv = await getStorage();
        const saved = mmkv.getString(storageKey);
        if (!saved) return;
        const value: NavidromeConnection = JSON.parse(saved);
        if (active && value.server && value.username && value.salt && value.token) setConnection(value);
      } catch {
        // Allow reconnecting if the saved credentials cannot be read.
      } finally {
        if (active) setLoading(false);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  async function connect(server: string, username: string, password: string) {
    if (operation.current || loading) return;
    operation.current = true;
    setBusy(true);
    try {
      const next = await createConnection(server, username, password);
      await connectToNavidrome(next);
      if (Platform.OS !== 'web') (await getStorage()).set(storageKey, JSON.stringify(next));
      if (connection) await client.cancelQueries({ queryKey: ['navidrome', connection.salt] });
      setConnection(next);
      if (connection) client.removeQueries({ queryKey: ['navidrome', connection.salt] });
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }

  async function disconnect() {
    if (operation.current || loading) return;
    operation.current = true;
    setBusy(true);
    try {
      if (Platform.OS !== 'web') (await getStorage()).remove(storageKey);
      await client.cancelQueries({ queryKey: ['navidrome'] });
      setConnection(null);
      client.removeQueries({ queryKey: ['navidrome'] });
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }

  return <ConnectionContext.Provider value={{ connection, loading, busy, connect, disconnect }}>{children}</ConnectionContext.Provider>;
}

export function useConnection() {
  const value = useContext(ConnectionContext);
  if (!value) throw new Error('ConnectionProvider is missing');
  return value;
}
