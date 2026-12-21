import { useSyncExternalStore } from 'react';

const initialTimeline = { position: 0, duration: 0, volume: 1 };

export function createPlaybackTimeline() {
  let snapshot = initialTimeline;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    update: (next: Partial<typeof initialTimeline>) => {
      const value = { ...snapshot, ...next };
      if (value.position === snapshot.position && value.duration === snapshot.duration && value.volume === snapshot.volume) return;
      snapshot = value;
      listeners.forEach((listener) => listener());
    },
  };
}

export function useTimeline(store: ReturnType<typeof createPlaybackTimeline>) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

export function useTimelineVolume(store: ReturnType<typeof createPlaybackTimeline>) {
  return useSyncExternalStore(store.subscribe, () => store.getSnapshot().volume, () => store.getSnapshot().volume);
}
