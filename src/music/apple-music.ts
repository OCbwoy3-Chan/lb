import { useQuery } from '@tanstack/react-query';
import { requireOptionalNativeModule } from 'expo';
import * as MusicLibrary from 'expo-music-library';
import { Platform } from 'react-native';

export type NowPlayingSong = {
  id: string;
  title: string;
  artist: string;
  hasArtwork: boolean;
  isPlaying: boolean;
};

type AppleMusicPlayerModule = {
  getStateAsync(): Promise<NowPlayingSong | null>;
  playSongAsync(id: string): Promise<void>;
  toggleAsync(): Promise<void>;
  skipNextAsync(): Promise<void>;
};

export const appleMusicPlayer = Platform.OS === 'ios'
  ? requireOptionalNativeModule<AppleMusicPlayerModule>('AppleMusicPlayer')
  : null;

export const musicPermissionKey = ['apple-music', 'permission'] as const;

export function useMusicPermission() {
  return useQuery({
    queryKey: musicPermissionKey,
    queryFn: async () => {
      if (!await MusicLibrary.isAvailableAsync()) return null;
      return MusicLibrary.getPermissionsAsync();
    },
    enabled: Platform.OS === 'ios',
  });
}
