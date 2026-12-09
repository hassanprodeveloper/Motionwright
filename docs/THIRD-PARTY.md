# Third-party projects

One row per open-source project Motionwright uses or adapts: name, URL, licence (SPDX), version pinned, how used (bundled / downloaded program / adapted parts).

| Project | Licence | Version | How used |
| ------- | ------- | ------- | -------- |
| defuddle (https://github.com/kepano/defuddle) | MIT | 0.19.13 | bundled npm dependency: page text to Markdown for `fetch_page` (spec 011) |
| linkedom (https://github.com/WebReflection/linkedom) | ISC | 0.18.15 | bundled npm dependency: DOM for Defuddle, runs no scripts and loads nothing (spec 011) |
| robots-parser (https://github.com/samclarke/robots-parser) | MIT | 3.1.2 | bundled npm dependency: robots.txt rules before a page fetch (spec 011) |
| specification.social | MIT     | n/a     | Inspiration only (per-limit status, source and checked date in destination presets, spec 013); no code or data used |
| yazl (https://github.com/thejoshwolfe/yazl) | MIT | 3.3.1 (types: @types/yazl 3.3.1, MIT, dev only) | bundled npm dependency; streaming zip writer for the data export (spec 016) |
| node-vibrant (Vibrant-Colors/node-vibrant on GitHub) | MIT (packages/node-vibrant/LICENSE.md in the repo) | 4.0.4 | bundled npm dependency: palette from logo PNG bytes in main (spec 012); pure JavaScript, run inside Electron 45.6.1 |
| css-tree (csstree/csstree on GitHub) | MIT | 3.2.1 | bundled npm dependency: reads font-family and colour declarations from fetched site CSS (spec 012); @types/css-tree 3.2.0 is dev only |
| DESIGN.md format (https://github.com/google-labs-code/design.md) | Apache-2.0 | `@google/design.md` 0.4.0 (alpha) | Format adopted for the design brief (spec 014); the npm package is a **dev dependency** used only by a lint test, never shipped |
| yaml (https://github.com/eemeli/yaml) | ISC | 2.9.1 | bundled npm dependency: front matter of the design brief (spec 014) |
| youtube-agent-skill (https://github.com/Jakeschincariol/youtube-agent-skill) | MIT, Copyright (c) 2026 Jake Schincariol | commit a2feb2104981a375ffd4f87ee04f4f5344ac43c6 (no tags) | adapted text only: hook shapes and rules rewritten into the YouTube platform guide (spec 017); licence copy in `resources/platforms/youtube/LICENSE-youtube-agent-skill`; no code used |
