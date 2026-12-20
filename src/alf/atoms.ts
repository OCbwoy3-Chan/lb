import { atoms as baseAtoms } from '@bsky.app/alf';
import type { CSSProperties } from 'react';
import { Platform, type ViewStyle } from 'react-native';

// CSS-only properties are supported by React Native Web but not native views.
function webStyle(style: CSSProperties): ViewStyle | undefined {
  return Platform.OS === 'web' ? (style as ViewStyle) : undefined;
}

const shortTransition = {
  transitionDuration: '100ms',
  transitionTimingFunction: 'ease-out',
} satisfies CSSProperties;

export const atoms = {
  ...baseAtoms,

  // Screen layout and media.
  h_full_vh: webStyle({ height: '100vh' }),
  util_screen_outer: Platform.OS === 'web'
    ? webStyle({ minHeight: '100dvh' })
    : { height: '100%' as const },
  bg_transparent: { backgroundColor: 'transparent' },
  aspect_square: { aspectRatio: 1 },
  aspect_card: { aspectRatio: 1200 / 630 },

  // Web transitions.
  transition_none: webStyle({ transitionProperty: 'none' }),
  transition_timing_default: webStyle(shortTransition),
  transition_all: webStyle({ ...shortTransition, transitionProperty: 'all' }),
  transition_color: webStyle({
    ...shortTransition,
    transitionProperty: 'color, background-color, border-color, text-decoration-color, fill, stroke',
  }),
  transition_opacity: webStyle({ ...shortTransition, transitionProperty: 'opacity' }),
  transition_transform: webStyle({ ...shortTransition, transitionProperty: 'transform' }),
  transition_delay_50ms: webStyle({ transitionDelay: '50ms' }),

  // Web keyframes are declared in global.css.
  fade_in: webStyle({ animationName: 'alf-fade-in', animationDuration: '150ms', animationTimingFunction: 'ease-out' }),
  fade_out: webStyle({ animationName: 'alf-fade-out', animationDuration: '150ms', animationTimingFunction: 'ease-out', animationFillMode: 'forwards' }),
  zoom_in: webStyle({ animationName: 'alf-zoom-in', animationDuration: '100ms', animationTimingFunction: 'ease-out' }),
  zoom_out: webStyle({ animationName: 'alf-zoom-out', animationDuration: '100ms', animationTimingFunction: 'ease-out' }),
  slide_in_left: webStyle({ animationName: 'alf-slide-in-left', animationDuration: '300ms', animationTimingFunction: 'ease-out' }),
  slide_out_left: webStyle({ animationName: 'alf-slide-out-left', animationDuration: '150ms', animationTimingFunction: 'ease-in', animationFillMode: 'forwards' }),
  zoom_fade_in: webStyle({ animationName: 'alf-zoom-fade-in', animationDuration: '200ms', animationTimingFunction: 'ease-out' }),

  sr_only: webStyle({
    position: 'absolute',
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    borderWidth: 0,
  }),
  scrollbar_offset: {
    transform: Platform.OS === 'web'
      ? [{ translateX: 'calc(var(--removed-body-scroll-bar-size, 0px) / -2)' as `${number}%` }]
      : [],
  },

  // App-specific names and typography.
  items_center: baseAtoms.align_center,
  gap_2: baseAtoms.gap_2xs,
  px_20: { paddingHorizontal: 20 },
  pt_16: baseAtoms.pt_lg,
  pb_12: baseAtoms.pb_md,
  font_semibold: baseAtoms.font_semi_bold,
  text_tab_label: { fontSize: 11 },
  text_screen_title: { fontSize: 34, letterSpacing: -1 },
} as const;
