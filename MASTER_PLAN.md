# Epic: Pear Music — Now Playing overhaul

Each ticket should be independently implementable and testable. Preserve Pear Music's visual identity while aiming for native iOS interaction quality.

## Phase 1: Foundations

### PM-01: Refactor playback state architecture
**Priority:** P0 · **Complexity:** High

- Establish a single authoritative playback state.
- Synchronize the mini-player, full player, queue, and native media session.
- Use React Native MMKV for persistent playback preferences and queue restoration.
- Prevent progress updates from triggering unnecessary component re-renders.
- Preserve Navidrome integration and Teal.fm scrobbling.

### PM-02: Rebuild Now Playing layout
**Priority:** P0 · **Complexity:** Medium

- Remove the redundant Now Playing heading.
- Rebuild responsive spacing and alignment.
- Replace the oversized Material Design controls.
- Use system typography and SF Symbols.
- Respect safe areas and accessibility settings.
- Remove development overlays from production builds.

### PM-03: Implement artwork-derived ambient backgrounds
**Priority:** P1 · **Complexity:** Medium

- Extract representative colors from album artwork.
- Generate subtle ambient gradients.
- Use neutral charcoal for monochromatic artwork.
- Maintain foreground contrast.
- Cache extracted colors.
- Animate transitions between tracks.

## Phase 2: Player components

### PM-04: Redesign album artwork
**Priority:** P1 · **Complexity:** Medium

- Responsive square artwork sizing.
- Restrained corner rounding.
- Smooth loading and track transitions.
- Subtle scaling based on playback state.
- Missing artwork fallback.

### PM-05: Rebuild track metadata and actions
**Priority:** P1 · **Complexity:** Medium

- Refine title and artist typography.
- Handle long track names.
- Add navigable artist and album references.
- Implement favorite synchronization with optimistic updates.
- Add a native track context menu.

Context menu actions:

- Go to Album
- Go to Artist
- Play Next
- Play Later
- Add to Playlist
- Favorite/Unfavorite
- Track Information
- Share

### PM-06: Redesign transport controls
**Priority:** P0 · **Complexity:** Low

- Minimalist previous, play/pause, and next controls.
- Remove the oversized colored playback circle.
- Implement correct previous-track behavior.
- Add haptic feedback.
- Prevent layout shifts during buffering.

### PM-07: Rebuild playback scrubber
**Priority:** P0 · **Complexity:** Medium

- Smoothly interpolated progress.
- Elapsed and remaining timestamps.
- Tabular numerals.
- Tap-to-seek and drag-to-seek.
- Expanded slider appearance while scrubbing.
- Prevent conflicts between playback updates and active gestures.
- Synchronize with the actual seek position.

### PM-08: Implement native volume control
**Priority:** P1 · **Complexity:** High

- Control system media volume where supported.
- Synchronize physical volume button changes.
- Handle external audio route volume changes.
- Provide platform-specific fallbacks.
- Distinguish application gain from system volume.

### PM-09: Implement native audio route picker
**Priority:** P1 · **Complexity:** Medium

- Native iOS audio route selection.
- AirPlay support.
- Bluetooth support.
- Reflect the active audio route.
- Gracefully handle unsupported platforms.

## Phase 3: Playback queue

### PM-10: Rebuild playback queue UI
**Priority:** P0 · **Complexity:** Medium

- Compact currently playing header.
- Smaller, consistently sized track rows.
- Track artwork, title, artist, and reorder handles.
- Display the actual playback source.
- Independently scrollable queue.
- Prevent clipping against playback controls.
- Preserve scroll position.

### PM-11: Implement interactive queue management
**Priority:** P0 · **Complexity:** High

- Drag-and-drop reordering.
- Swipe-to-remove.
- Tap to play.
- Play Next insertion.
- Play Later insertion.
- Clear queue.
- Correctly handle duplicate tracks.
- Synchronize mutations with the playback engine.

### PM-12: Implement queue source tracking
**Priority:** P1 · **Complexity:** Medium

Distinguish between:

- Album playback.
- Playlist playback.
- Library playback.
- Manually queued tracks.
- Automatically recommended tracks.

Display appropriate queue sections and source metadata.

### PM-13: Improve shuffle and repeat
**Priority:** P0 · **Complexity:** Medium

- Compact playback mode controls.
- Shuffle on/off.
- Repeat off/all/one.
- Preserve the current track when shuffling.
- Restore original ordering when disabling shuffle.
- Persist preferences in MMKV.
- Clearly differentiate active and inactive states.

### PM-14: Implement library-based autoplay
**Priority:** P2 · **Complexity:** High

- Extend exhausted queues using relevant Navidrome tracks.
- Use artist, genre, album, and listening history where available.
- Avoid unintended duplicate recommendations.
- Separate autoplay tracks from manually queued tracks.
- Persist the autoplay preference.

## Phase 4: Lyrics

### PM-15: Implement lyrics retrieval and parsing
**Priority:** P1 · **Complexity:** Medium

- Retrieve available lyrics from supported sources.
- Parse synchronized LRC lyrics.
- Support unsynchronized lyrics.
- Cache lyrics.
- Handle missing lyrics and instrumental tracks.
- Cancel stale requests when changing tracks.

### PM-16: Build synchronized lyrics interface
**Priority:** P1 · **Complexity:** High

- Highlight the active lyric line.
- Automatically follow playback.
- Support tap-to-seek.
- Suspend automatic scrolling during manual scrolling.
- Resume synchronization afterward.
- Animate line transitions.
- Respect accessibility and Reduce Motion settings.

## Phase 5: Navigation and animations

### PM-17: Implement unified player modes
**Priority:** P0 · **Complexity:** Medium

Implement three modes within the same player:

- Artwork
- Lyrics
- Queue

Keep transport controls, volume, and progress anchored while switching modes. Preserve playback and mode-specific state.

### PM-18: Implement interactive player dismissal
**Priority:** P1 · **Complexity:** Medium

- Swipe-down dismissal.
- Interactive gesture tracking.
- Velocity-based dismissal.
- Cancelable transitions.
- Resolve conflicts with queue and lyrics scrolling.

### PM-19: Implement mini-player transitions
**Priority:** P1 · **Complexity:** High

- Coordinated expansion and collapse.
- Artwork and metadata transitions.
- Interruptible Reanimated animations.
- Preserve playback throughout transitions.
- Provide Reduce Motion alternatives.

## Phase 6: Native media integration

### PM-20: Integrate iOS Now Playing metadata
**Priority:** P0 · **Complexity:** High

- Lock screen metadata.
- Control Center metadata.
- System-provided Dynamic Island media presentation.
- Album artwork.
- Playback position and duration.
- Immediate metadata updates when changing tracks.

### PM-21: Implement remote media commands
**Priority:** P0 · **Complexity:** High

- Play/pause.
- Previous/next.
- Seeking.
- Headphone controls.
- Bluetooth media commands.
- Synchronization between native commands and React Native state.

### PM-22: Handle background playback and interruptions
**Priority:** P0 · **Complexity:** High

- Background audio playback.
- Incoming call interruptions.
- Audio focus changes.
- Headphone disconnection.
- Bluetooth and AirPlay route changes.
- Appropriate playback resumption.

## Phase 7: Advanced audio features

### PM-23: Implement crossfade
**Priority:** P2 · **Complexity:** High

- Configurable crossfade duration.
- Smooth gain transitions.
- Gapless transitions where supported.
- Correct playback metadata transitions.
- Compatibility checks against the existing playback engine.

Do not expose the feature unless it is genuinely supported.

## Phase 8: Quality assurance

### PM-24: Improve accessibility
**Priority:** P1 · **Complexity:** Medium

- VoiceOver labels.
- Accessible playback sliders.
- Accessible queue reordering.
- Minimum 44-point touch targets.
- Dynamic Type.
- Reduce Motion.
- Appropriate contrast.

### PM-25: Optimize player performance
**Priority:** P1 · **Complexity:** Medium

- Memoize expensive components.
- Virtualize long queues.
- Cache artwork and extracted colors.
- Eliminate unnecessary re-renders.
- Move gesture-driven animations off the JS thread where possible.
- Investigate memory leaks and animation stuttering.

### PM-26: Verify Expo and production build compatibility
**Priority:** P0 · **Complexity:** Medium

- Preserve Expo Go compatibility where possible.
- Isolate features requiring native modules.
- Implement graceful fallbacks.
- Preserve the existing GitHub Actions IPA workflow.
- Do not introduce cloud development builds.
- Document native functionality that cannot be tested in Expo Go.

### PM-27: Perform regression testing
**Priority:** P0 · **Complexity:** Medium

- Navidrome authentication and streaming.
- Favorite synchronization.
- Playlist management.
- Teal.fm scrobbling.
- Playback restoration.
- Queue consistency.
- Missing artwork and lyrics.
- Network failures.
- Multiple iPhone screen sizes.
- Type checking, linting, and automated tests.

---

**27 tickets total.**

| Priority | Meaning | Tickets |
|---|---|---:|
| P0 | Essential functionality | 12 |
| P1 | Polish and experience | 13 |
| P2 | Advanced features | 2 |

I'd implement PM-01 through PM-07 first. Crossfade, autoplay, and some native integrations may require additional investigation of the existing playback engine before implementation.