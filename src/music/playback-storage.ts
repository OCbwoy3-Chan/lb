import type { MMKV } from 'react-native-mmkv';

import type { NavidromeSong } from './navidrome';

export type PlaybackSnapshot = {
  current: NavidromeSong | null;
  queue: NavidromeSong[];
  recentlyPlayed: NavidromeSong[];
  shuffledIds: string[] | null;
  repeat: 'off' | 'all' | 'one';
  volume: number;
  position: number;
};

let storage: Promise<MMKV> | undefined;

function getStorage() {
  storage ??= import('react-native-mmkv')
    .then(({ createMMKV }) => createMMKV({ id: 'listeningbuddies.playback' }))
    .catch((error: unknown) => {
      storage = undefined;
      throw error;
    });
  return storage;
}

function normalizeSong(value: unknown): NavidromeSong | null {
  if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'string'
    || !('title' in value) || typeof value.title !== 'string') return null;
  const song: NavidromeSong = { id: value.id, title: value.title };
  for (const field of ['artist', 'album', 'coverArt', 'suffix', 'starred'] as const) {
    if (field in value && typeof (value as Record<string, unknown>)[field] === 'string') {
      song[field] = (value as Record<string, string>)[field];
    }
  }
  if ('duration' in value && typeof value.duration === 'number' && Number.isFinite(value.duration)) {
    song.duration = Math.max(0, value.duration);
  }
  return song;
}

function normalizeQueue(value: unknown): NavidromeSong[] {
  if (!Array.isArray(value)) return [];
  return value.map(normalizeSong).filter((song): song is NavidromeSong => song !== null);
}

export async function openPlaybackStorage(account: string) {
  try {
    const mmkv = await getStorage();
    const key = `playback.v1.${account}`;
    let saved: PlaybackSnapshot | null = null;
    try {
      const value = JSON.parse(mmkv.getString(key) ?? 'null');
      if (value && typeof value === 'object') {
        saved = {
          current: normalizeSong(value.current),
          queue: normalizeQueue(value.queue),
          recentlyPlayed: normalizeQueue(value.recentlyPlayed).slice(0, 20),
          shuffledIds: Array.isArray(value.shuffledIds) ? value.shuffledIds.filter((id: unknown) => typeof id === 'string') : null,
          repeat: value.repeat === 'all' || value.repeat === 'one' ? value.repeat : 'off',
          volume: Number.isFinite(value.volume) ? Math.min(1, Math.max(0, value.volume)) : 1,
          position: Number.isFinite(value.position) ? Math.max(0, value.position) : 0,
        };
      }
    } catch {
      // A damaged snapshot should never prevent playback.
    }
    if (saved) {
      try {
        const position = JSON.parse(mmkv.getString(`${key}.position`) ?? 'null');
        if (position?.id === saved.current?.id && Number.isFinite(position?.seconds)) saved.position = Math.max(0, position.seconds);
      } catch {
        // The last full snapshot is still usable.
      }
      const volume = mmkv.getNumber(`${key}.volume`);
      if (volume !== undefined && Number.isFinite(volume)) saved.volume = Math.max(0, Math.min(1, volume));
    }
    return {
      saved,
      savePosition: (id: string, seconds: number) => {
        try { mmkv.set(`${key}.position`, JSON.stringify({ id, seconds })); } catch { /* Optional persistence. */ }
      },
      saveVolume: (volume: number) => {
        try { mmkv.set(`${key}.volume`, volume); } catch { /* Optional persistence. */ }
      },
      save: (snapshot: PlaybackSnapshot) => {
        try {
          mmkv.set(key, JSON.stringify({
            ...snapshot,
            current: normalizeSong(snapshot.current),
            queue: normalizeQueue(snapshot.queue),
            recentlyPlayed: normalizeQueue(snapshot.recentlyPlayed),
          }));
        } catch { /* Playback remains available. */ }
      },
    };
  } catch {
    // MMKV is unavailable in some development environments.
    return null;
  }
}

