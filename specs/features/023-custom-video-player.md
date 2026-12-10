---
id: 023
title: Custom video player (Video.js 10)
status: draft # draft | approved | in-progress | done
---

## Goal

Every video in the app plays in one branded, size-adaptive player instead of the browser's default controls, with in-app fullscreen.

## Prior art

Searched GitHub on 2026-12-09 (`mw-researcher`).

| Library                            | Stars | Licence         | Result                                                                                                                                                                                                                  |
| ---------------------------------- | ----- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Video.js 10** (`@videojs/react`) | 40.3k | Apache-2.0      | **Chosen.** React 19 peer (`^18 \|\| ^19`), ships types, v10 GA 2026-10-01, release 10.8.0 on 2026-12-05. Composable parts (`PlayButton`, `TimeSlider`, `FullscreenButton`), CSS-variable skins, minimal Scaffold skin. |
| Vidstack                           | 3.7k  | MIT             | Rejected: security-only maintenance.                                                                                                                                                                                    |
| Plyr                               | 30k   | MIT             | Rejected: no React wrapper, slow, points to Video.js 10.                                                                                                                                                                |
| media-chrome                       | 2.8k  | MIT             | Rejected: React 19 unconfirmed, points to Video.js for new projects.                                                                                                                                                    |
| ReactPlayer                        | 10.3k | MIT             | Rejected: custom UI unverified.                                                                                                                                                                                         |
| Remotion player                    | 78.6k | Custom, non-OSI | Rejected: licence (ADR 0005/0015).                                                                                                                                                                                      |

Apache-2.0 is allowed (ADR 0005/0015). Unverified and to be settled by the spike (first task): in-app fullscreen, a download button in default skins, speed/shortcuts/captions/loop support, import paths, and playback of our `mediaUrl` files in Electron. Pin the exact version.

## User stories

- As a user, I want a player that matches the app, so that videos feel part of the product.
- As a user, I want fullscreen to fill the app window, so that no separate window opens.
- As a user, I want the player to fit any video shape and container, so that it works anywhere.

## Acceptance criteria

- [ ] One `MotionPlayer` component replaces every native `<video controls>`: `ResultMedia.tsx` and `VersionDrawer.tsx`.
- [ ] It takes `src`, `title`, `aspectRatio`, and optional `poster`, `showDownload` (default `false`), `loop`.
- [ ] It fills its container, keeps the video's aspect ratio (letterboxed), and works at any size, including the drawer and the result view.
- [ ] Fullscreen fills the app window (a fixed layer over the app); no OS fullscreen or new window opens. `Esc` and the button exit it.
- [ ] Controls: play/pause, seek bar with time, volume/mute, fullscreen, and a settings menu with playback speed and loop. Picture-in-picture when the platform supports it.
- [ ] Keyboard: `Space`/`k` play, `←`/`→` seek 5 s, `↑`/`↓` volume, `m` mute, `f` fullscreen, `l` loop.
- [ ] No download control unless `showDownload` is true.
- [ ] Controls auto-hide while playing and show on pointer move or focus; all controls are keyboard-reachable and labelled.
- [ ] Styling uses Astryx tokens / the `motionwright` theme; works in light and dark.
- [ ] Playing a generated video from the app works in `pnpm dev`.
- [ ] `pnpm check` passes.

## Design

- **UI:** `components/player/MotionPlayer.tsx` (shell, aspect ratio, fullscreen layer), `PlayerControls.tsx`, `PlayerMenu.tsx`, built from Video.js 10 parts and Astryx tokens. Each file < 150 lines.
- **Logic:** `lib/use-player-shortcuts.ts` (key map, pure and unit tested); `lib/player-fullscreen.ts` (in-app fullscreen state, `Esc` handling).
- **IPC:** none. **Data:** none (speed and loop are per-session state).

## Out of scope

- Streaming (HLS/DASH), playlists, subtitle authoring, remembering position across sessions.
- Changing slides, PDF or image previews.

## Tasks

- [ ] Spike (throwaway): Video.js 10 in Electron with a `mediaUrl` file, in-app fullscreen, and no download control; record findings here.
- [ ] Add pinned `@videojs/react`; `MotionPlayer` shell with aspect ratio and tests.
- [ ] Custom controls (play, seek, volume, time) and auto-hide.
- [ ] In-app fullscreen layer and `Esc` handling.
- [ ] Settings menu: speed, loop, optional PiP, `showDownload` prop.
- [ ] Keyboard shortcuts hook, test first.
- [ ] Swap into `ResultMedia.tsx` and `VersionDrawer.tsx`.
- [ ] Verify in the running app, mark spec done, log slice to Traject.

## Open questions

- Does Video.js 10 need a fallback for in-app fullscreen (own CSS layer), or does it support one? Answered by the spike.
