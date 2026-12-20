import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useRef, type PropsWithChildren } from 'react';
import { Alert } from 'react-native';

import { appleMusicPlayer, useMusicPermission, type NowPlayingSong } from './apple-music';

type PlayerCommand = { type: 'play'; id: string } | { type: 'toggle' } | { type: 'next' };

type PlayerContextValue = {
  song: NowPlayingSong | null;
  available: boolean;
  busy: boolean;
  pendingSongId?: string;
  playSong: (id: string) => void;
  toggle: () => void;
  skipNext: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);
const playerKey = ['apple-music', 'player'] as const;

export function PlayerProvider({ children }: PropsWithChildren) {
  const { _ } = useLingui();
  const client = useQueryClient();
  const permission = useMusicPermission();
  const available = !!appleMusicPlayer && !!permission.data?.granted;
  const commandPending = useRef(false);

  const state = useQuery({
    queryKey: playerKey,
    queryFn: () => appleMusicPlayer!.getStateAsync(),
    enabled: available,
    refetchInterval: 1000,
  });

  const command = useMutation({
    mutationFn: async (action: PlayerCommand) => {
      if (!appleMusicPlayer) throw new Error('Apple Music playback unavailable');
      switch (action.type) {
        case 'play': return appleMusicPlayer.playSongAsync(action.id);
        case 'toggle': return appleMusicPlayer.toggleAsync();
        case 'next': return appleMusicPlayer.skipNextAsync();
      }
    },
    onError: () => {
      Alert.alert(_(msg`Playback unavailable`), _(msg`Could not play this song. Check your Apple Music access and try again.`));
    },
    onSettled: async () => {
      try {
        await client.invalidateQueries({ queryKey: playerKey });
      } finally {
        commandPending.current = false;
      }
    },
  });

  function run(action: PlayerCommand) {
    if (!available || commandPending.current) return;
    commandPending.current = true;
    command.mutate(action);
  }

  const song = available ? state.data ?? null : null;

  return (
    <PlayerContext.Provider value={{
      song,
      available,
      busy: command.isPending,
      pendingSongId: command.isPending && command.variables.type === 'play' ? command.variables.id : undefined,
      playSong: (id) => run(song?.id === id ? { type: 'toggle' } : { type: 'play', id }),
      toggle: () => run({ type: 'toggle' }),
      skipNext: () => run({ type: 'next' }),
    }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('PlayerProvider is missing');
  return player;
}
