# 0024. `app-media://` hosts for outputs, elements and attachments

Status: Accepted · Date: 2026-12-11 · Amends 0016 · Spec 053

## Context

ADR 0016 serves files to the renderer through a read-only `app-media://` protocol, one URL shape per data area. Its shapes are tied to generations, the old voice/music/media libraries and brand kit folders. ADR 0023 replaced generations with sessions and outputs, and the element library replaces the three old libraries. The old shapes now point at folders that are deleted on first launch.

## Decision

The `app-media://` protocol, its security rules (GET and HEAD only, range support, UUID ids, no `..` or encoded separators, real-path check against a jail folder, bare 404 for anything else) and the CSP stay as in 0016. The URL shapes become:

- `app-media://output/<sessionId>/<outputId>/v<n>/<file…>` — jail `<data>/sessions/<sessionId>/outputs/<outputId>/v<n>/`. Extensions `.mp4 .webm .png .jpg .webp .svg .wav .mp3 .m4a`. Never `output.json`, `.html` or `.pdf` (PDFs leave only through export, as in 0016).
- `app-media://element/<elementId>/<file>` — one plain file name; jail `<data>/library/<kind>/<elementId>/`. Images, svg, fonts (`.ttf .otf .woff2`), audio and video. Never `element.json`. Responses carry `access-control-allow-origin: *` for fonts, as brand files did.
- `app-media://attachment/<sessionId>/<file>` — one plain file name; jail `<data>/sessions/<sessionId>/attachments/`. `.png .jpg .webp .gif`. Never the `.json` records.
- `app-media://voice-sample/<id>` stays (spec 038); voice-pack samples are also shown as `pack` voice elements through it.

Removed: `app-media://<generationId>/…`, `app-media://library/…`, `app-media://brand/…`, `app-media://brand-session/…`.

The resolvers live in `src/main/media/serve-harness.ts`; URL builders in `src/shared/assets/media-url.ts`. An svg is shown only through `<img>`, so it cannot run code; svg imports with `<script>` are refused at import (spec 053 AC-18).

## Consequences

- No window flag or CSP change: `img-src`, `media-src` and `font-src` already allow `app-media:`.
- Every new shape has resolver tests for escapes, records, non-UUID ids, other extensions and symlinks (spec 053 AC-38).
- A new data area still needs one resolver and its tests, not a new mechanism.
