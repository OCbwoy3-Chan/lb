import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { createContext, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Alert, AppState, Platform } from 'react-native';

import { useConnection } from './connection-provider';
import { getArtworkUrl, getStreamUrl, pageSize, setSongFavorite, type NavidromeConnection, type NavidromeSong } from './navidrome';
import { useSongs } from './use-songs';
import { openPlaybackStorage, type PlaybackSnapshot } from './playback-storage';
import { createPlaybackTimeline, useTimeline, useTimelineVolume } from './playback-timeline';

type PlayerContextValue = {
  song: (NavidromeSong & { isPlaying: boolean }) | null;
  available: boolean;
  busy: boolean;
  failed: boolean;
  audioUnavailable: boolean;
  canSkipNext: boolean;
  canSkipPrevious: boolean;
  canSkipPreviousTrack: boolean;
  recentlyPlayed: NavidromeSong[];
  pendingSongId?: string;
  favoriteBusy: boolean;
  toggleFavorite: () => void;
  upcoming: NavidromeSong[];
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  playSong: (id: string) => void;
  toggle: () => void;
  skipNext: () => void;
  skipPrevious: () => void;
  skipPreviousTrack: () => void;
  seek: (seconds: number) => void;
};

const disconnectedPlayer: PlayerContextValue = {
  song: null,
  available: false,
  busy: false,
  failed: false,
  audioUnavailable: false,
  canSkipNext: false,
  canSkipPrevious: false,
  canSkipPreviousTrack: false,
  recentlyPlayed: [],
  favoriteBusy: false,
  toggleFavorite: () => {},
  upcoming: [],
  shuffle: false,
  repeat: 'off',
  toggleShuffle: () => {},
  cycleRepeat: () => {},
  playSong: () => {},
  toggle: () => {},
  skipNext: () => {},
  skipPrevious: () => {},
  skipPreviousTrack: () => {},
  seek: () => {},
};

const PlayerContext = createContext<PlayerContextValue | null>(null);
const AudioContext = createContext<{ timeline: ReturnType<typeof createPlaybackTimeline>; changeVolume: (volume: number) => void }>({
  timeline: createPlaybackTimeline(),
  changeVolume: () => {},
});

function activateMediaSession(audio: AudioPlayer, connection: NavidromeConnection, song: NavidromeSong) {
  audio.setActiveForLockScreen(true, {
    title: song.title,
    artist: song.artist,
    albumTitle: song.album,
    artworkUrl: song.coverArt ? getArtworkUrl(connection, song.coverArt, 400) : undefined,
  }, { isLiveStream: false });
}

function getPlaybackQueue(items: NavidromeSong[], shuffledIds: string[] | null) {
  if (!shuffledIds) return items;
  const rank = new Map(shuffledIds.map((id, index) => [id, index]));
  const seed = shuffledIds[1] ?? shuffledIds[0] ?? '';
  // Shuffle later library pages independently so fetching more music cannot reorder the current queue.
  return items.map((song, index) => {
    const position = rank.get(song.id);
    if (position !== undefined) return { song, group: position, order: 0 };
    let order = 2166136261;
    for (const character of seed + song.id) order = Math.imul(order ^ character.charCodeAt(0), 16777619);
    return { song, group: shuffledIds.length + Math.floor(index / pageSize), order };
  }).sort((a, b) => a.group - b.group || a.order - b.order).map(({ song }) => song);
}

export function PlayerProvider({ children }: PropsWithChildren) {
  const { connection } = useConnection();
  const { _ } = useLingui();
  const { query, items } = useSongs();
  const queryClient = useQueryClient();
  const [session, setSession] = useState<{ audio: AudioPlayer; salt: string } | null>(null);
  const audio = session && session.salt === connection?.salt ? session.audio : null;
  const [status, setStatus] = useState<AudioStatus | null>(null);
  const latestStatus = useRef<AudioStatus | null>(null);
  const [timeline] = useState(createPlaybackTimeline);
  const [restoredQueue, setRestoredQueue] = useState<NavidromeSong[]>([]);
  const storage = useRef<Awaited<ReturnType<typeof openPlaybackStorage>>>(null);
  const restorePosition = useRef<number | null>(null);
  const restoring = useRef(false);
  const lastSaved = useRef(0);
  const loadedSong = useRef<NavidromeSong | null>(null);
  const playbackStarted = useRef(false);
  const [current, setCurrent] = useState<NavidromeSong | null>(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState<NavidromeSong[]>([]);
  const [pendingSongId, setPendingSongId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);
  const [repeat, setRepeat] = useState<PlayerContextValue['repeat']>('off');
  const pending = useRef(false);
  const active = useRef<AudioPlayer | null>(null);
  const libraryQueue = useMemo(() => {
    const songs = new Map(restoredQueue.map((song) => [song.id, song]));
    for (const song of items) songs.set(song.id, song);
    return [...songs.values()];
  }, [items, restoredQueue]);
  const currentSong = libraryQueue.find((song) => song.id === current?.id) ?? current;
  const queue = useMemo(() => getPlaybackQueue(libraryQueue, shuffledIds), [libraryQueue, shuffledIds]);

  const saveSnapshot = useEffectEvent(() => {
    if (!storage.current || !audio || active.current !== audio) return;
    const snapshot: PlaybackSnapshot = {
      current: currentSong, queue: libraryQueue, recentlyPlayed, shuffledIds, repeat,
      position: restorePosition.current ?? timeline.getSnapshot().position,
      volume: timeline.getSnapshot().volume,
    };
    storage.current.save(snapshot);
  });

  useEffect(() => {
    if (audio) saveSnapshot();
  }, [audio, currentSong, libraryQueue, recentlyPlayed, shuffledIds, repeat]);

  const persistPosition = useEffectEvent(() => {
    if (!loadedSong.current) return;
    storage.current?.savePosition(loadedSong.current.id, restorePosition.current ?? timeline.getSnapshot().position);
  });

  const favoriteMutation = useMutation({
    mutationFn: ({ connection, id, favorite }: { connection: NavidromeConnection; id: string; favorite: boolean }) =>
      setSongFavorite(connection, id, favorite),
    onSuccess: async (_, { connection, id, favorite }) => {
      const queryKey = ['navidrome', connection.salt, 'songs'];
      await queryClient.cancelQueries({ queryKey });
      const starred = favorite ? new Date().toISOString() : undefined;
      if (session?.salt === connection.salt && active.current && loadedSong.current?.id === id) {
        setCurrent((song) => song?.id === id ? { ...song, starred } : song);
        setRestoredQueue((songs) => songs.map((song) => song.id === id ? { ...song, starred } : song));
      }
      queryClient.setQueryData<InfiniteData<NavidromeSong[]>>(queryKey, (data) => data && ({
        ...data,
        pages: data.pages.map((page) => page.map((song) => song.id === id ? { ...song, starred } : song)),
      }));
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: () => Alert.alert(_(msg`Could not update favorite`), _(msg`Check your Navidrome connection and try again.`)),
  });

  const handleStatus = useEffectEvent((next: AudioStatus) => {
    if (!loadedSong.current) return;
    if (next.playing) playbackStarted.current = true;
    if (restorePosition.current !== null) {
      const player = active.current;
      if (next.error) {
        restorePosition.current = null;
        restoring.current = false;
        setBusy(false);
      } else if (player?.isLoaded && !restoring.current) {
        restoring.current = true;
        const position = Math.min(restorePosition.current, next.duration > 0 ? next.duration : restorePosition.current);
        void player.seekTo(position).catch(() => {}).finally(() => {
          if (active.current !== player) return;
          restorePosition.current = null;
          restoring.current = false;
          const position = Number.isFinite(player.currentTime) ? Math.max(0, player.currentTime) : 0;
          timeline.update({ position, duration: Number.isFinite(player.duration) ? Math.max(0, player.duration) : 0 });
          persistPosition();
          setBusy(false);
        });
      }
    }
    if (restorePosition.current === null) {
      timeline.update({
        position: Number.isFinite(next.currentTime) ? Math.max(0, next.currentTime) : 0,
        duration: Number.isFinite(next.duration) ? Math.max(0, next.duration) : 0,
      });
      if (Date.now() - lastSaved.current >= 5000 || next.didJustFinish || next.playing !== latestStatus.current?.playing) {
        lastSaved.current = Date.now();
        persistPosition();
      }
    }
    const previous = latestStatus.current;
    latestStatus.current = next;
    if (!previous || previous.playing !== next.playing || previous.isBuffering !== next.isBuffering
      || previous.error !== next.error || previous.didJustFinish !== next.didJustFinish) setStatus(next);
  });

  useEffect(() => {
    let disposed = false;
    let player: AudioPlayer | undefined;
    let subscription: ReturnType<AudioPlayer['addListener']> | undefined;
    let restoreTimeout: ReturnType<typeof setTimeout> | undefined;
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') persistPosition();
    });
    void (async () => {
      await Promise.resolve();
      if (disposed) return;
      setSession(null);
      setStatus(null);
      setCurrent(null);
      setRestoredQueue([]);
      setRecentlyPlayed([]);
      setShuffledIds(null);
      setRepeat('off');
      setBusy(false);
      setFailed(false);
      setAudioUnavailable(false);
      setPendingSongId(undefined);
      storage.current = null;
      restorePosition.current = null;
      restoring.current = false;
      pending.current = false;
      loadedSong.current = null;
      playbackStarted.current = false;
      latestStatus.current = null;
      lastSaved.current = 0;
      timeline.update({ position: 0, duration: 0, volume: 1 });
      if (!connection) return;
      try {
        const { createAudioPlayer, setAudioModeAsync } = await import('expo-audio');
        const savedStorage = await openPlaybackStorage(JSON.stringify([connection.server, connection.username]));
        if (disposed) return;
        if (Platform.OS !== 'web') await setAudioModeAsync({
          playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix',
        });
        if (disposed) return;
        storage.current = savedStorage;
        const saved = savedStorage?.saved;
        player = createAudioPlayer(null, { allowsExternalPlayback: false });
        active.current = player;
        player.volume = saved?.volume ?? 1;
        player.loop = saved?.repeat === 'one';
        timeline.update({ volume: player.volume, position: saved?.position ?? 0 });
        subscription = player.addListener('playbackStatusUpdate', (next) => { if (!disposed) handleStatus(next); });
        if (saved) {
          const restored = saved.current && !saved.queue.some((song) => song.id === saved.current?.id)
            ? [saved.current, ...saved.queue] : saved.queue;
          setRestoredQueue(restored);
          setRecentlyPlayed(saved.recentlyPlayed);
          setShuffledIds(saved.shuffledIds);
          setRepeat(saved.repeat);
          if (saved.current) {
            loadedSong.current = saved.current;
            setCurrent(saved.current);
            if (saved.position > 0) {
              restorePosition.current = saved.position;
              setBusy(true);
              restoreTimeout = setTimeout(() => {
                if (!disposed && !restoring.current && restorePosition.current !== null) {
                  restorePosition.current = null;
                  setBusy(false);
                }
              }, 15000);
            }
            player.replace({ uri: getStreamUrl(connection, saved.current, Platform.OS === 'ios') });
            player.volume = saved.volume;
            player.loop = saved.repeat === 'one';
            activateMediaSession(player, connection, saved.current);
          }
        }
        setSession({ audio: player, salt: connection.salt });
      } catch {
        if (!disposed) {
          setBusy(false);
          setAudioUnavailable(true);
        }
      }
    })();
    return () => {
      disposed = true;
      if (restoreTimeout) clearTimeout(restoreTimeout);
      persistPosition();
      appState.remove();
      active.current = null;
      subscription?.remove();
      player?.clearLockScreenControls();
      player?.remove();
    };
  }, [connection, timeline]);

  function reportError() {
    setFailed(true);
    Alert.alert(_(msg`Playback unavailable`), _(msg`Could not play this song. Check your Navidrome connection and try again.`));
  }

  async function run(action: () => Promise<void>, id?: string) {
    if (!audio || active.current !== audio || pending.current || restorePosition.current !== null || restoring.current) return;
    pending.current = true;
    setBusy(true);
    setPendingSongId(id);
    setFailed(false);
    try {
      await action();
    } catch {
      if (active.current === audio) reportError();
    } finally {
      if (active.current === audio) {
        pending.current = false;
        setBusy(false);
        setPendingSongId(undefined);
      }
    }
  }

  async function start(song: NavidromeSong) {
    const player = active.current;
    if (!player || player !== audio || !connection) return;
    player.pause();
    player.clearLockScreenControls();
    const loop = player.loop;
    restorePosition.current = null;
    latestStatus.current = null;
    loadedSong.current = song;
    playbackStarted.current = false;
    timeline.update({ position: 0, duration: 0 });
    storage.current?.savePosition(song.id, 0);
    setStatus(null);
    setCurrent(song);
    player.replace({ uri: getStreamUrl(connection, song, Platform.OS === 'ios') });
    player.volume = timeline.getSnapshot().volume;
    player.loop = loop;
    activateMediaSession(player, connection, song);
    player.play();
    setRecentlyPlayed((previous) => [song, ...previous.filter((item) => item.id !== song.id)].slice(0, 20));
  }

  function toggle() {
    if (!current || !audio) return;
    void run(async () => {
      if (status?.error || failed) return start(currentSong ?? current);
      if (audio.playing) {
        audio.pause();
        storage.current?.savePosition(current.id, audio.currentTime);
      } else {
        if (status?.didJustFinish || (audio.duration > 0 && audio.currentTime >= audio.duration)) await audio.seekTo(0);
        if (active.current === audio) audio.play();
      }
    }, current.id);
  }

  const currentIndex = queue.findIndex((song) => song.id === current?.id);
  const canSkipNext = currentIndex >= 0 && (currentIndex < queue.length - 1 || query.hasNextPage || repeat === 'all');
  const upcoming = useMemo(() => currentIndex < 0 ? [] : queue.slice(currentIndex + 1).concat(
    repeat === 'all' && !query.hasNextPage ? queue.slice(0, currentIndex) : [],
  ), [currentIndex, queue, repeat, query.hasNextPage]);

  function toggleShuffle() {
    if (shuffledIds) {
      setShuffledIds(null);
      return;
    }
    const ids = libraryQueue.filter((song) => song.id !== current?.id).map((song) => song.id);
    for (let index = ids.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [ids[index], ids[swap]] = [ids[swap], ids[index]];
    }
    setShuffledIds(current ? [current.id, ...ids] : ids);
  }

  function cycleRepeat() {
    const next = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
    setRepeat(next);
    if (active.current) active.current.loop = next === 'one';
  }

  function seek(seconds: number) {
    if (!current || !audio || !Number.isFinite(seconds)) return;
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    void run(async () => {
      await audio.seekTo(Math.max(0, Math.min(duration, seconds)), 50, 50);
      if (active.current !== audio) return;
      timeline.update({ position: audio.currentTime });
      storage.current?.savePosition(current.id, audio.currentTime);
    });
  }

  function skipPreviousTrack() {
    if (currentIndex > 0) void run(() => start(queue[currentIndex - 1]));
  }

  function skipPrevious() {
    if (!audio || !current) return;
    if (audio.currentTime > 3 || currentIndex === 0) seek(0);
    else skipPreviousTrack();
  }

  function skipNext() {
    if (!canSkipNext) return;
    void run(async () => {
      let next: NavidromeSong | undefined = queue[currentIndex + 1];
      let hasNextPage = query.hasNextPage;
      while (!next && hasNextPage && active.current === audio) {
        const result = await query.fetchNextPage({ cancelRefetch: false, throwOnError: true });
        const songs = new Map(libraryQueue.map((song) => [song.id, song]));
        for (const song of result.data?.pages.flat() ?? []) songs.set(song.id, song);
        const expandedQueue = getPlaybackQueue([...songs.values()], shuffledIds);
        next = expandedQueue[expandedQueue.findIndex((song) => song.id === current?.id) + 1];
        hasNextPage = result.hasNextPage;
      }
      if (!next && repeat === 'all') next = queue[0];
      if (next && active.current === audio) await start(next);
    });
  }

  const onFinish = useEffectEvent(skipNext);
  useEffect(() => {
    if (status?.didJustFinish && playbackStarted.current && restorePosition.current === null && !restoring.current) onFinish();
  }, [status?.didJustFinish]);

  const onPlaybackError = useEffectEvent(() => {
    Alert.alert(_(msg`Playback unavailable`), _(msg`Could not play this song. Check your Navidrome connection and try again.`));
  });
  useEffect(() => {
    if (status?.error) onPlaybackError();
  }, [status?.error]);

  const changeVolume = (volume: number) => {
    if (!active.current || !Number.isFinite(volume)) return;
    const value = Math.max(0, Math.min(1, volume));
    active.current.volume = value;
    timeline.update({ volume: value });
    // Preferences are saved independently of whether a track is loaded.
    storage.current?.saveVolume(value);
  };

  return (
    <AudioContext.Provider value={{ timeline, changeVolume }}>
      <PlayerContext.Provider value={connection && audio ? {
        song: currentSong ? { ...currentSong, isPlaying: !!status?.playing } : null,
        available: true,
        busy,
        failed: failed || !!status?.error,
        audioUnavailable: false,
        canSkipNext,
        canSkipPrevious: currentIndex >= 0,
        canSkipPreviousTrack: currentIndex > 0,
        recentlyPlayed,
        upcoming,
        shuffle: shuffledIds !== null,
        repeat,
        toggleShuffle,
        cycleRepeat,
        favoriteBusy: favoriteMutation.isPending,
        toggleFavorite: () => {
          if (!connection || !currentSong || favoriteMutation.isPending) return;
          favoriteMutation.mutate({ connection, id: currentSong.id, favorite: !currentSong.starred });
        },
        pendingSongId: pendingSongId ?? (status?.isBuffering && !status.error ? current?.id : undefined),
        playSong: (id) => {
          if (current?.id === id) return toggle();
          const song = libraryQueue.find((item) => item.id === id);
          if (song) void run(() => start(song), id);
        },
        toggle,
        skipNext,
        skipPrevious,
        skipPreviousTrack,
        seek,
      } : { ...disconnectedPlayer, audioUnavailable: !!connection && audioUnavailable }}>
        {children}
      </PlayerContext.Provider>
    </AudioContext.Provider>
  );
}

// Subscribe only where the timeline is visible, keeping library and tab updates
// independent of the frequent playback-position events.
export function usePlaybackTimeline() {
  const { timeline, changeVolume } = useContext(AudioContext);
  const snapshot = useTimeline(timeline);
  return { ...snapshot, setVolume: changeVolume };
}

export function usePlaybackVolume() {
  const { timeline, changeVolume } = useContext(AudioContext);
  return { volume: useTimelineVolume(timeline), setVolume: changeVolume };
}

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('PlayerProvider is missing');
  return player;
}
