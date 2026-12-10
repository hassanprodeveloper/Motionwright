# 0016. A read-only `app-media://` protocol plays videos in the chat

Status: Accepted · Date: 2026-12-09 · Amended in slice 8 (library audio) · Amended by 0024

## Context

The chat must play rendered videos that live in the generation folder. The window runs with `contextIsolation`, `sandbox` and no Node (`src/main/window.ts`), and the page is served by the dev server or a `file://` bundle under a strict CSP. The renderer cannot read arbitrary files, and loosening `webSecurity` or allowing `file://` media would let the page read any file.

## Decision

- Main registers a custom scheme `app-media://` (`protocol.registerSchemesAsPrivileged` before ready, with `stream` and `supportFetchAPI`, no other privilege; `protocol.handle` after ready). No window flag changes.
- URL shape: `app-media://<generationId>/<relative path>`. The handler accepts only a UUID generation id, only files under `<generations>/<id>/versions/`, only the `.mp4` extension, only GET and HEAD. It rejects `..`, encoded separators, absolute paths and any path whose real path (symlinks resolved) leaves the versions folder. Anything else is a 404 with no detail.
- The renderer CSP gains `media-src app-media:` and nothing else.
- Range requests are honoured so the player can seek.

## Consequences

- The renderer gets read access to rendered videos only, never to other files. A page cannot guess other users' folders: the folder is the user's own.
- Later slices (gallery thumbnails, older versions) extend the allowed extensions and prefix in one function, with a new test, not a new mechanism.
- If a future change needs the renderer to read other files, it needs its own ADR.

## Amendment (2026-12-09, slice 8): library audio

- A second URL shape serves library audio: `app-media://library/<voices|music>/<entryId>/<file>`. The host is the literal `library`; `<entryId>` is a UUID; `<file>` is one plain file name (no separators, no `..`).
- Allowed only under `<data>/libraries/<voices|music>/<entryId>/`, with real-path checks against that folder, extensions `.wav .mp3 .m4a .ogg .flac`, GET and HEAD, range support. Everything else is a bare 404, as before.
- The renderer CSP already has `media-src app-media:`; nothing else changes.

## Amendment (2026-12-09, slice 10): brand kit assets

- A third URL shape serves a kit's logo and fonts to the editor preview: `app-media://brand/<kitId>/<file>`. The host is the literal `brand`; `<kitId>` is a UUID; `<file>` is one plain file name.
- Allowed only under `<data>/brand-kits/<kitId>/assets/`, with real-path checks against that folder, extensions `.png .jpg .webp .svg .ttf .otf .woff2`, GET and HEAD, range support. `kit.json` and everything else is a bare 404.
- Brand responses carry `access-control-allow-origin: *` because the browser fetches fonts cross-origin. The renderer CSP gains `font-src app-media:` (images already allow `app-media:`). Nothing else changes; no window security flag is touched. The renderer shows an svg only through `<img>`, so it cannot run code.

## Amendment (2026-12-09, slice 9): PNG stills

- The allowed extensions gain `.png` (images, slides and PDF page previews under `<generation>/versions/`). Same jail, symlink and range rules. PDFs are never served to the renderer; downloads go through the Gallery export in the main process.
- The renderer CSP already has `img-src 'self' data: app-media:` since slice 6; it gains nothing in slice 9.

## Amendment (2026-12-09, spec 026): attachments and Reference media

- `app-media://<generationId>/attachments/<file>` serves a generation's attached images and thumbnails: one level under `<generation>/attachments/`, extensions `.png .jpg .webp .gif`, same UUID, real-path and symlink checks, GET and HEAD, range support. The `.json` metadata files are never served.
- `app-media://library/media/<entryId>/<file>` serves the Reference media library (images only; the audio libraries still serve audio only). Same checks as the other library shapes.
- The renderer CSP already allows `img-src app-media:`; nothing else changes and no window flag is touched.

## Amendment (2026-12-09, spec 038): voice samples

- `app-media://voice-sample/<id>` serves one installed voice-pack sample. `<id>` must be a catalogue id (`src/shared/voice-samples.ts`); the file path comes from the catalogue, never from the URL.
- Allowed only under `<tools>/voice-pack/<version>/`, with real-path and symlink checks, audio served as `audio/wav`, GET and HEAD, range support. Anything else, or a missing pack, is a bare 404. No CSP change (`media-src app-media:` already exists).
