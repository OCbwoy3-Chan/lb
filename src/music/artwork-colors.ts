import { Image } from 'expo-image';
import { Platform } from 'react-native';

type RGB = [number, number, number];
export type AmbientColors = readonly [string, string, string];
export const neutralAmbient: AmbientColors = ['#353439', '#25252A', '#18181C'];
const base83 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';
const cache = new Map<string, Promise<AmbientColors>>();
const cacheLimit = 64;

function decode83(value: string) {
  return [...value].reduce((result, character) => result * 83 + base83.indexOf(character), 0);
}

function linear(value: number) {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function srgb(value: number) {
  const channel = Math.max(0, Math.min(1, value));
  return (channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055) * 255;
}

// A small BlurHash preserves the artwork's low-frequency color information without decoding full-size pixels in JS.
export function sampleBlurhash(hash: string): RGB[] {
  const size = decode83(hash[0]);
  const width = size % 9 + 1;
  const height = Math.floor(size / 9) + 1;
  if (hash.length !== 4 + 2 * width * height) return [];
  const dc = decode83(hash.slice(2, 6));
  const max = (decode83(hash[1]) + 1) / 166;
  const coefficients: RGB[] = [[linear(dc >> 16), linear((dc >> 8) & 255), linear(dc & 255)]];
  for (let index = 1; index < width * height; index++) {
    const value = decode83(hash.slice(4 + 2 * index, 6 + 2 * index));
    const channels = [Math.floor(value / 361), Math.floor(value / 19) % 19, value % 19];
    coefficients.push(channels.map((channel) => {
      const normalized = (channel - 9) / 9;
      return Math.sign(normalized) * normalized ** 2 * max;
    }) as RGB);
  }
  const samples: RGB[] = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      const rgb: RGB = [0, 0, 0];
      coefficients.forEach((color, index) => {
        const basis = Math.cos(Math.PI * x * (index % width) / 5)
          * Math.cos(Math.PI * y * Math.floor(index / width) / 5);
        color.forEach((channel, component) => { rgb[component] += channel * basis; });
      });
      samples.push(rgb.map(srgb) as RGB);
    }
  }
  return samples;
}

function chroma(rgb: RGB) { return Math.max(...rgb) - Math.min(...rgb); }

function average(samples: RGB[]): RGB {
  return [0, 1, 2].map((channel) => samples.reduce((sum, rgb) => sum + rgb[channel], 0) / samples.length) as RGB;
}

function shade(rgb: RGB, weight: number) {
  // Cap even pure white at a dark surface value, preserving contrast with white player text.
  return `rgb(${rgb.map((channel) => Math.round(24 + channel * weight)).join(',')})`;
}

export function colorsFromSamples(samples: RGB[]): AmbientColors {
  const colorful = samples.filter((rgb) => chroma(rgb) >= 24);
  if (colorful.length < Math.max(1, samples.length * 0.15)) return neutralAmbient;
  const ranked = [...colorful].sort((a, b) => chroma(b) - chroma(a));
  const primary = average(ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 2))));
  const secondary = average(samples);
  return [shade(primary, 0.24), shade(secondary, 0.16), shade(secondary, 0.06)];
}

async function sampleWeb(uri: string): Promise<RGB[]> {
  const response = await fetch(uri);
  if (!response.ok) return [];
  const bitmap = await createImageBitmap(await response.blob());
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 8;
    const context = canvas.getContext('2d');
    if (!context) return [];
    context.drawImage(bitmap, 0, 0, 8, 8);
    const { data } = context.getImageData(0, 0, 8, 8);
    const samples: RGB[] = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 128) samples.push([data[i], data[i + 1], data[i + 2]]);
    }
    return samples;
  } finally { bitmap.close(); }
}

export function getAmbientColors(uri: string): Promise<AmbientColors> {
  const cached = cache.get(uri);
  if (cached) return cached;
  const result = (async () => {
    if (Platform.OS === 'web') return colorsFromSamples(await sampleWeb(uri));
    const hash = await Image.generateBlurhashAsync(uri, [3, 3]);
    return hash ? colorsFromSamples(sampleBlurhash(hash)) : neutralAmbient;
  })().catch(() => {
    cache.delete(uri);
    return neutralAmbient;
  });
  cache.set(uri, result);
  if (cache.size > cacheLimit) cache.delete(cache.keys().next().value!);
  return result;
}
