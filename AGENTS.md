This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Design direction

Listening Buddies should feel like a modern iOS app built with SwiftUI. Use Apple Music as inspiration for the music experience and Apple's Liquid Glass design language for navigation and controls. Maintain Listening Buddies' own visual identity and purple accent.

- Follow the [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines), particularly the guidance on [materials](https://developer.apple.com/design/human-interface-guidelines/materials).
- Prefer real system UI through Expo Router and `@expo/ui/swift-ui` where it fits the feature. Use native stacks, large navigation titles, search, sheets, menus, sliders, and SF Symbols. Preserve platform-specific implementations for Android and web.
- Favor system typography, generous spacing, clear section hierarchy, subtle separators, and edge-to-edge scrolling with safe-area-aware controls. Keep the interface content-focused and free of decorative badges, redundant headings, heavy borders, and unnecessary card containers.
- Reuse the theme, typography, and shared UI components in `src/alf/` and `src/components/ui/`. Use semantic colors and the existing accent consistently across light and dark appearance.

## Liquid Glass

- Apply native glass to floating navigation and interactive controls, such as tab bars, toolbars, and player actions. Keep artwork, lists, and reading surfaces simple and unobstructed.
- Prefer the glass appearance supplied by system components. For custom controls, use `expo-glass-effect` and reuse shared glass components such as `GlassIconButton`.
- Default to regular glass for legibility. Reserve clear glass for richly colored media backgrounds where controls remain readable. Let content flow beneath floating controls with appropriate scroll insets and edge treatments.
- Use native availability checks and provide a coherent themed surface on unsupported OS versions and platforms. Respect reduced transparency and increased contrast where supported.
- Keep glass layers and shadows restrained. Avoid stacking translucent layers or applying costly blur effects to every row or card.

## Music experience

- Let album art lead the visual hierarchy. Use square artwork, consistent image sizing, compact song rows, and distinct primary and secondary metadata. Use actual available artwork and sensible placeholders.
- Maintain a persistent mini-player integrated with native tabs where supported. Keep track information, playback controls, and the transition to the full player easy to reach.
- Give the full player an immersive artwork-first layout with readable track information, a responsive seek control, and familiar playback controls. A subdued artwork-derived background may establish atmosphere while preserving contrast.
- Use native navigation, scrolling, grouping, and search patterns for browsing and library management. Design useful loading, empty, and error states that match the surrounding interface.

## Native interaction and accessibility

- Prefer platform transitions and press feedback. For custom gestures and animations, use the existing Reanimated and Gesture Handler stack, keeping continuous motion on the UI runtime. Make direct manipulation responsive, interruptible, and spring-based where appropriate.
- Respect reduced motion, font scaling, screen readers, and safe areas. Provide descriptive accessibility labels and states for controls, sufficient contrast, and at least 44-point iOS touch targets or the platform equivalent.
- Review visual changes in both appearance modes, with long text and different screen sizes. Verify native interactions on a device or simulator when available and check platform fallbacks.

For UI implementation, consult the matching Expo SDK documentation for [SwiftUI](https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/), [GlassEffect](https://docs.expo.dev/versions/latest/sdk/glass-effect/), and [native tabs](https://docs.expo.dev/versions/latest/sdk/router/native-tabs/), following the version rule below.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
