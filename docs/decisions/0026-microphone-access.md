# 0026. The microphone is allowed for the app's own page only

Status: Accepted · Date: 2026-12-10 · Spec 038 (slice C, "Record your voice")

> Ported from `main` (originally ADR 0020/0021 there; renumbered because the harness uses 0020-0025). Port: spec 058.

## Context

The "Add voice" panel can record the user's own voice in the app. The renderer uses `getUserMedia({ audio })`, which Electron answers through the session's permission handlers. With no handler Electron grants every permission request. ADR 0011 and the "Don't touch" rule keep `contextIsolation`, `sandbox` and `nodeIntegration: false` as they are.

## Decision

- A new file, `src/main/permissions.ts`, installs a request handler and a check handler on the default session before the window opens. `src/main/window.ts` and its security flags are not changed.
- Allowed: permission `media` with audio only (no `video` type), asked by the app's own page. That page is the dev server origin (`ELECTRON_RENDERER_URL`, development only) or the built `renderer/index.html` file (packaged).
- Denied: every other permission (camera, screen capture, geolocation, notifications, clipboard, MIDI and the rest), every other origin, every other local file, and any mixed audio and video request.
- macOS: before granting, main calls `systemPreferences.askForMediaAccess('microphone')` and follows the answer, so the system prompt appears on first use. `electron-builder.yml` sets `mac.extendInfo.NSMicrophoneUsageDescription`. Builds are unsigned with the hardened runtime off, so no audio-input entitlement is needed; turning the hardened runtime on later needs `com.apple.security.device.audio-input`.
- The recording stays in the renderer's memory until the user presses "Use this recording". It then goes to main as wav bytes (`voices:addOwnFromRecording`, 10 MB cap, rights confirmation required) and is stored like any added voice. Nothing is uploaded, and nothing is recorded in the background.

## Consequences

- A page that is not ours (for example one opened by a link) cannot reach the microphone.
- A new capability, such as the camera, needs its own decision and a change to `permissions.ts` with a test.
