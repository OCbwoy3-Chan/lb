import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { createContext, useContext, useEffect, useEffectEvent, useRef, useState, type PropsWithChildren } from 'react';
import { Alert, Platform } from 'react-native';

import { useConnection } from './connection-provider';
import { getArtworkUrl, getStreamUrl, type NavidromeSong } from './navidrome';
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

export function PlayerProvider({ children }: PropsWithChildren) {
  const { connection } = useConnection();
  const { _ } = useLingui();
  const { query, items } = useSongs();
  const [audio, setAudio] = useState<AudioPlayer | null>(null);
  const [status, setStatus] = useState<AudioStatus | null>(null);
  const [current, setCurrent] = useState<NavidromeSong | null>(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState<NavidromeSong[]>([]);
  const [pendingSongId, setPendingSongId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const pending = useRef(false);
  const active = useRef<AudioPlayer | null>(null);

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
      pending.current = false;
      if (!connection) return;
      try {
        const { createAudioPlayer } = await import('expo-audio');
        if (disposed) return;
        player = createAudioPlayer(null);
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
    audio.replace({ uri: getStreamUrl(connection, song) });
    setCurrent(song);
    audio.setActiveForLockScreen(true, {
      title: song.title,
      artist: song.artist,
      albumTitle: song.album,
      artworkUrl: song.coverArt ? getArtworkUrl(connection, song.coverArt, 400) : undefined,
    });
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

  const currentIndex = items.findIndex((song) => song.id === current?.id);
  const canSkipNext = currentIndex >= 0 && (currentIndex < items.length - 1 || query.hasNextPage);

  function seek(seconds: number) {
    if (!current || !audio || !Number.isFinite(seconds)) return;
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    void run(() => audio.seekTo(Math.max(0, Math.min(duration, seconds))));
  }

  function skipPrevious() {
    if (currentIndex > 0) void run(() => start(items[currentIndex - 1]));
  }

  function skipNext() {
    if (!canSkipNext) return;
    void run(async () => {
      let next: NavidromeSong | undefined = items[currentIndex + 1];
      if (!next && query.hasNextPage) {
        const result = await query.fetchNextPage({ cancelRefetch: false, throwOnError: true });
        const knownIds = new Set(items.map((song) => song.id));
        next = result.data?.pages.flat().find((song) => !knownIds.has(song.id));
      }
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
        song: current ? { ...current, isPlaying: !!status?.playing } : null,
        available: true,
        busy,
        failed: failed || !!status?.error,
        audioUnavailable: false,
        canSkipNext,
        canSkipPrevious: currentIndex > 0,
        recentlyPlayed,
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
