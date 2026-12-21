import { md5 } from '@noble/hashes/legacy.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

import { getOAuthClient } from '@/auth/client';

export type NavidromeConnection = {
  server: string;
  username: string;
  salt: string;
  token: string;
};

export type NavidromeSong = {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  coverArt?: string;
  duration?: number;
  suffix?: string;
  starred?: string;
};

type SubsonicResponse = {
  status: 'ok' | 'failed';
  error?: { code: number };
  searchResult3?: { song?: NavidromeSong[] };
};

export function normalizeServer(value: string) {
  const url = new URL(value.trim());
  if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid server URL');
  }
  return url.href.replace(/\/+$/, '');
}

export async function createConnection(server: string, username: string, password: string): Promise<NavidromeConnection> {
  const salt = typeof globalThis.crypto?.getRandomValues === 'function'
    ? bytesToHex(globalThis.crypto.getRandomValues(new Uint8Array(16)))
    : await (await getOAuthClient()).runtime.generateNonce(16);
  // Subsonic token authentication requires MD5(password + salt).
  return {
    server: normalizeServer(server),
    username: username.trim(),
    salt,
    token: bytesToHex(md5(utf8ToBytes(password + salt))),
  };
}

export function navidromeUrl(connection: NavidromeConnection, endpoint: string, parameters: Record<string, string> = {}) {
  const query = new URLSearchParams({
    ...parameters,
    u: connection.username,
    t: connection.token,
    s: connection.salt,
    v: '1.16.1',
    c: 'Listening Buddies',
    f: 'json',
  });
  return `${connection.server}/rest/${endpoint}.view?${query}`;
}

async function request(connection: NavidromeConnection, endpoint: string, parameters = {}, signal?: AbortSignal): Promise<SubsonicResponse> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 15_000);
  signal?.addEventListener('abort', abort);
  if (signal?.aborted) abort();
  try {
    const response = await fetch(navidromeUrl(connection, endpoint, parameters), { signal: controller.signal });
    if (!response.ok) throw new Error('Navidrome request failed');
    const data: SubsonicResponse | undefined = (await response.json())['subsonic-response'];
    if (data?.status !== 'ok') throw new Error('Navidrome request failed');
    return data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export async function connectToNavidrome(connection: NavidromeConnection) {
  await request(connection, 'ping');
}

export const pageSize = 50;

export async function getSongs(connection: NavidromeConnection, offset: number, signal?: AbortSignal) {
  const response = await request(connection, 'search3', {
    query: '',
    artistCount: '0',
    albumCount: '0',
    songCount: String(pageSize),
    songOffset: String(offset),
  }, signal);
  return response.searchResult3?.song ?? [];
}

export async function setSongFavorite(connection: NavidromeConnection, id: string, favorite: boolean) {
  await request(connection, favorite ? 'star' : 'unstar', { id });
}

export function getStreamUrl(connection: NavidromeConnection, song: NavidromeSong, preferOriginal = false) {
  // Original iOS-compatible files support byte-range requests and have a finite duration.
  const nativeFormats = ['mp3', 'm4a', 'aac', 'alac', 'flac', 'wav', 'aiff', 'aif', 'caf', 'mp4'];
  const original = preferOriginal && nativeFormats.includes(song.suffix?.toLowerCase() ?? '');
  return navidromeUrl(connection, 'stream', original ? { id: song.id, format: 'raw' } : { id: song.id });
}

export function getArtworkUrl(connection: NavidromeConnection, coverArt: string, size = 200) {
  return navidromeUrl(connection, 'getCoverArt', { id: coverArt, size: String(size) });
}
