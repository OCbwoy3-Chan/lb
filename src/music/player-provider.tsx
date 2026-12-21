import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { createContext, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Alert, Platform } from 'react-native';

import { useConnection } from './connection-provider';
import { getArtworkUrl, getStreamUrl, pageSize, setSongFavorite, type NavidromeConnection, type NavidromeSong } from './navidrome';
import { useSongs } from './use-songs';

type PlayerContextValue = {
  song: (NavidromeSong & { isPlaying: boolean }) | null;
  available: boolean;
  busy: boolean;
  failed: boolean;
  audioUnavailable: boolean;
  canSkipNext: boolean;
  canSkipPrevious: boolean;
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
  seek: () => {},
};

const PlayerContext = createContext<PlayerContextValue | null>(null);
const AudioContext = createContext<{ audio: AudioPlayer | null; changeVolume: (volume: number) => void }>({
  audio: null,
  changeVolume: () => {},
});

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
  const [audio, setAudio] = useState<AudioPlayer | null>(null);
  const [status, setStatus] = useState<AudioStatus | null>(null);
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
  const currentSong = items.find((song) => song.id === current?.id) ?? current;
  const queue = useMemo(() => getPlaybackQueue(items, shuffledIds), [items, shuffledIds]);

  const favoriteMutation = useMutation({
    mutationFn: ({ connection, id, favorite }: { connection: NavidromeConnection; id: string; favorite: boolean }) =>
      setSongFavorite(connection, id, favorite),
    onSuccess: async (_, { connection, id, favorite }) => {
      const queryKey = ['navidrome', connection.salt, 'songs'];
      await queryClient.cancelQueries({ queryKey });
      const starred = favorite ? new Date().toISOString() : undefined;
      queryClient.setQueryData<InfiniteData<NavidromeSong[]>>(queryKey, (data) => data && ({
        ...data,
        pages: data.pages.map((page) => page.map((song) => song.id === id ? { ...song, starred } : song)),
      }));
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: () => Alert.alert(_(msg`Could not update favorite`), _(msg`Check your Navidrome connection and try again.`)),
  });

  useEffect(() => {
    let disposed = false;
    let player: AudioPlayer | undefined;
    let subscription: ReturnType<AudioPlayer['addListener']> | undefined;
    // Create the external audio resource only on the client after the connection is restored.
    void Promise.resolve().then(async () => {
      if (disposed) return;
      setCurrent(null);
      setRecentlyPlayed([]);
      setStatus(null);
      setAudio(null);
      setBusy(false);
      setFailed(false);
      setAudioUnavailable(false);
      setPendingSongId(undefined);
      setShuffledIds(null);
      setRepeat('off');
      pending.current = false;
      if (!connection) return;
      try {
        const { createAudioPlayer } = await import('expo-audio');
        if (disposed) return;
        player = createAudioPlayer(null, { allowsExternalPlayback: false });
        active.current = player;
        subscription = player.addListener('playbackStatusUpdate', (next) => {
          setStatus((previous) => previous && previous.playing === next.playing && previous.isBuffering === next.isBuffering
            && previous.error === next.error && previous.didJustFinish === next.didJustFinish ? previous : next);
        });
        setAudio(player);
      } catch {
        if (!disposed) setAudioUnavailable(true);
      }
    });
    return () => {
      disposed = true;
      active.current = null;
      subscription?.remove();
      player?.clearLockScreenControls();
      player?.remove();
    };
  }, [connection]);

  function reportError() {
    setFailed(true);
    Alert.alert(_(msg`Playback unavailable`), _(msg`Could not play this song. Check your Navidrome connection and try again.`));
  }

  async function run(action: () => Promise<void>, id?: string) {
    if (!audio || pending.current) return;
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
    if (!audio || !connection) return;
    if (Platform.OS !== 'web') {
      const { setAudioModeAsync } = await import('expo-audio');
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      });
    }
    if (active.current !== audio) return;
    audio.pause();
    audio.clearLockScreenControls();
    audio.replace({ uri: getStreamUrl(connection, song, Platform.OS === 'ios') });
    setCurrent(song);
    audio.setActiveForLockScreen(true, {
      title: song.title,
      artist: song.artist,
      albumTitle: song.album,
      artworkUrl: song.coverArt ? getArtworkUrl(connection, song.coverArt, 400) : undefined,
    }, { isLiveStream: false });
    audio.play();
    setRecentlyPlayed((previous) => [song, ...previous.filter((item) => item.id !== song.id)].slice(0, 20));
  }

  function toggle() {
    if (!current || !audio) return;
    void run(async () => {
      if (status?.error || failed) return start(current);
      if (audio.playing) audio.pause();
      else {
        if (status?.didJustFinish || (audio.duration > 0 && audio.currentTime >= audio.duration)) await audio.seekTo(0);
        if (active.current === audio) audio.play();
      }
    }, current.id);
  }

  const currentIndex = queue.findIndex((song) => song.id === current?.id);
  const canSkipNext = currentIndex >= 0 && (currentIndex < queue.length - 1 || query.hasNextPage || repeat === 'all');
  const upcoming = currentIndex < 0 ? [] : queue.slice(currentIndex + 1).concat(
    repeat === 'all' && !query.hasNextPage ? queue.slice(0, currentIndex) : [],
  );

  function toggleShuffle() {
    if (shuffledIds) {
      setShuffledIds(null);
      return;
    }
    const ids = items.filter((song) => song.id !== current?.id).map((song) => song.id);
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
    void run(() => audio.seekTo(Math.max(0, Math.min(duration, seconds)), 50, 50));
  }

  function skipPrevious() {
    if (!audio || !current) return;
    if (audio.currentTime > 3 || currentIndex === 0) {
      seek(0);
    } else if (currentIndex > 0) {
      void run(() => start(queue[currentIndex - 1]));
    }
  }

  function skipNext() {
    if (!canSkipNext) return;
    void run(async () => {
      let next: NavidromeSong | undefined = queue[currentIndex + 1];
      if (!next && query.hasNextPage) {
        const result = await query.fetchNextPage({ cancelRefetch: false, throwOnError: true });
        const songs = new Map(result.data?.pages.flat().map((song) => [song.id, song]));
        const expandedQueue = getPlaybackQueue(Array.from(songs.values()), shuffledIds);
        next = expandedQueue[expandedQueue.findIndex((song) => song.id === current?.id) + 1];
      }
      if (!next && repeat === 'all') next = queue[0];
      if (next && active.current === audio) await start(next);
    });
  }

  const onFinish = useEffectEvent(skipNext);
  useEffect(() => {
    if (status?.didJustFinish) onFinish();
  }, [status?.didJustFinish]);

  const onPlaybackError = useEffectEvent(() => {
    Alert.alert(_(msg`Playback unavailable`), _(msg`Could not play this song. Check your Navidrome connection and try again.`));
  });
  useEffect(() => {
    if (status?.error) onPlaybackError();
  }, [status?.error]);

  return (
    <AudioContext.Provider value={{
      audio: connection ? audio : null,
      changeVolume: (volume) => {
        if (active.current) active.current.volume = volume;
      },
    }}>
      <PlayerContext.Provider value={connection && audio ? {
        song: currentSong ? { ...currentSong, isPlaying: !!status?.playing } : null,
        available: true,
        busy,
        failed: failed || !!status?.error,
        audioUnavailable: false,
        canSkipNext,
        canSkipPrevious: currentIndex >= 0,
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
          const song = items.find((item) => item.id === id);
          if (song) void run(() => start(song), id);
        },
        toggle,
        skipNext,
        skipPrevious,
        seek,
      } : { ...disconnectedPlayer, audioUnavailable }}>
        {children}
      </PlayerContext.Provider>
    </AudioContext.Provider>
  );
}

// Subscribe only where the timeline is visible, keeping library and tab updates
// independent of the frequent playback-position events.
export function usePlaybackTimeline() {
  const { audio, changeVolume } = useContext(AudioContext);
  const [status, setStatus] = useState<AudioStatus | null>(() => audio?.currentStatus ?? null);
  const [volume, setVolume] = useState(() => audio?.volume ?? 1);

  useEffect(() => {
    if (!audio) return;
    const subscription = audio.addListener('playbackStatusUpdate', setStatus);
    return () => subscription.remove();
  }, [audio]);

  return {
    position: audio && status && Number.isFinite(status.currentTime) ? status.currentTime : 0,
    duration: audio && status && Number.isFinite(status.duration) ? status.duration : 0,
    volume,
    setVolume: (value: number) => {
      if (!audio) return;
      changeVolume(value);
      setVolume(value);
    },
  };
}

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('PlayerProvider is missing');
  return player;
}
