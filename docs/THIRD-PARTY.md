# Third-party projects

One row per open-source project Motionwright uses or adapts: name, URL, licence (SPDX), version pinned, how used (bundled / downloaded program / adapted parts).

| Project | Licence | Version | How used |
| ------- | ------- | ------- | -------- |
| defuddle (https://github.com/kepano/defuddle) | MIT | 0.19.13 | bundled npm dependency: page text to Markdown for `fetch_page` (spec 011) |
| linkedom (https://github.com/WebReflection/linkedom) | ISC | 0.18.15 | bundled npm dependency: DOM for Defuddle, runs no scripts and loads nothing (spec 011) |
| robots-parser (https://github.com/samclarke/robots-parser) | MIT | 3.1.2 | bundled npm dependency: robots.txt rules before a page fetch (spec 011) |
| specification.social | MIT     | n/a     | Inspiration only (per-limit status, source and checked date in destination presets, spec 013); no code or data used |
| yazl (https://github.com/thejoshwolfe/yazl) | MIT | 3.3.1 (types: @types/yazl 3.3.1, MIT, dev only) | bundled npm dependency; streaming zip writer for the data export (spec 016) |
