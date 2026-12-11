# 0025. Navigation and external links

Status: Accepted

## Context

`window.ts` passed every `window.open` URL to `shell.openExternal` and had no navigation guard. A link in
model text or an injected page could open `file:`, `smb:` or other OS protocol handlers, or navigate the main
window (which holds the `window.api` bridge) to a remote page. Security review M2.

## Decision

- `setWindowOpenHandler` always denies the new window and opens the URL externally only for `https:` and
  `mailto:`.
- `will-navigate` and `will-redirect` are cancelled unless the target is the app itself (the dev server
  origin, or the packaged `index.html`).
- `contextIsolation`, `sandbox` and `nodeIntegration` are unchanged.

## Consequences

Plain `http:` links no longer open; the logic lives in `src/main/window-guards.ts` with unit tests.
