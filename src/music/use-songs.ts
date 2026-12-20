import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useConnection } from './connection-provider';
import { getSongs, pageSize, type NavidromeSong } from './navidrome';

export function useSongs() {
  const { connection } = useConnection();
  const query = useInfiniteQuery({
    queryKey: ['navidrome', connection?.salt, 'songs'],
    queryFn: ({ pageParam, signal }) => getSongs(connection!, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, offset) => lastPage.length === pageSize ? offset + pageSize : undefined,
    enabled: !!connection,
    staleTime: 30_000,
    retry: false,
  });

  const items = useMemo(() => {
    const uniqueSongs = new Map<string, NavidromeSong>();
    for (const page of query.data?.pages ?? []) {
      for (const song of page) uniqueSongs.set(song.id, song);
    }
    return Array.from(uniqueSongs.values());
  }, [query.data]);

  return { query, items };
}
