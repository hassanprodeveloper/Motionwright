# Third-party projects

One row per open-source project Motionwright uses or adapts: name, URL, licence (SPDX), version pinned, how used (bundled / downloaded program / adapted parts).

| Project                                                                                       | Licence                                                                       | Version                                                                                             | How used                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| defuddle (https://github.com/kepano/defuddle)                                                 | MIT                                                                           | 0.19.13                                                                                             | bundled npm dependency: page text to Markdown for `fetch_page` (spec 011)                                                                                                                                                                                                                                                                |
| linkedom (https://github.com/WebReflection/linkedom)                                          | ISC                                                                           | 0.18.15                                                                                             | bundled npm dependency: DOM for Defuddle, runs no scripts and loads nothing (spec 011)                                                                                                                                                                                                                                                   |
| robots-parser (https://github.com/samclarke/robots-parser)                                    | MIT                                                                           | 3.1.2                                                                                               | bundled npm dependency: robots.txt rules before a page fetch (spec 011)                                                                                                                                                                                                                                                                  |
| specification.social                                                                          | MIT                                                                           | n/a                                                                                                 | Inspiration only (per-limit status, source and checked date in destination presets, spec 013); no code or data used                                                                                                                                                                                                                      |
| yazl (https://github.com/thejoshwolfe/yazl)                                                   | MIT                                                                           | 3.3.1 (types: @types/yazl 3.3.1, MIT, dev only)                                                     | bundled npm dependency; streaming zip writer for the data export (spec 016)                                                                                                                                                                                                                                                              |
| electron-builder (https://github.com/electron-userland/electron-builder)                      | MIT                                                                           | 26.18.0 (devDependency)                                                                             | build tool for the installer; not shipped inside the app (spec 018)                                                                                                                                                                                                                                                                      |
| node-vibrant (Vibrant-Colors/node-vibrant on GitHub)                                          | MIT (packages/node-vibrant/LICENSE.md in the repo)                            | 4.0.4                                                                                               | bundled npm dependency: palette from logo PNG bytes in main (spec 012); pure JavaScript, run inside Electron 45.6.1                                                                                                                                                                                                                      |
| css-tree (csstree/csstree on GitHub)                                                          | MIT                                                                           | 3.2.1                                                                                               | bundled npm dependency: reads font-family and colour declarations from fetched site CSS (spec 012); @types/css-tree 3.2.0 is dev only                                                                                                                                                                                                    |
| DESIGN.md format (https://github.com/google-labs-code/design.md)                              | Apache-2.0                                                                    | `@google/design.md` 0.4.0 (alpha)                                                                   | Format adopted for the design brief (spec 014); the npm package is a **dev dependency** used only by a lint test, never shipped                                                                                                                                                                                                          |
| yaml (https://github.com/eemeli/yaml)                                                         | ISC                                                                           | 2.9.1                                                                                               | bundled npm dependency: front matter of the design brief (spec 014)                                                                                                                                                                                                                                                                      |
| youtube-agent-skill (https://github.com/Jakeschincariol/youtube-agent-skill)                  | MIT, Copyright (c) 2026 Jake Schincariol                                      | commit a2feb2104981a375ffd4f87ee04f4f5344ac43c6 (no tags)                                           | adapted text only: hook shapes and rules rewritten into the YouTube platform guide (spec 017); licence copy in `resources/platforms/youtube/LICENSE-youtube-agent-skill`; no code used                                                                                                                                                   |
| iArt motion skills (https://github.com/iart-ai/motion-skills + 19 pack repos) | MIT, Copyright (c) 2026 iart.ai | pinned per recipe (commits in spec 061) | adapted text only: recipe guidance rewritten for HyperFrames (spec 061); licence copy in `src/main/tools/packs/motion/LICENSE-iart-motion-skills`; no code used |
| logo-design-skill (https://github.com/kaankiziltug/logo-design-skill)                         | MIT, Copyright (c) 2026 kaankiziltug                                          | commit 9e92d677c1c4b971c13f492d62d81a3de7d27442                                                     | adapted text and a few ported checks (spec 048): logo process rules in `src/main/tools/packs/brand-kit/guidance.ts`, SVG checks in `logo-svg.ts`; its 1,432-logo library (third-party trademarks) is not used; licence copy in `resources/brand-kit/LICENSE-logo-design-skill`                                                           |
| open-design brandkit skill (https://github.com/nexu-io/open-design/tree/main/skills/brandkit) | MIT (skill folder, Copyright (c) 2026 Leonxlnx); the repository is Apache-2.0 | commit 7a50edc86d8bfc64dd702b3ebf33b438c4c22ac5                                                     | adapted text only (spec 048): brand strategy and art direction rules in `guidance.ts`; the image-generation prompt is not used; licence copy in `resources/brand-kit/LICENSE-open-design-brandkit`                                                                                                                                       |
| ui-ux-pro-max-skill (nextlevelbuilder/ui-ux-pro-max-skill on GitHub)                          | MIT, Copyright (c) 2024 Next Level Builder                                    | `main` as fetched 2026-12-10 (commit not recorded)                                                  | data only: colors.csv and ui-reasoning.csv converted to the offline industry palette table (spec 049); licence copy in `resources/brand-kit/LICENSE-ui-ux-pro-max`; no code used                                                                                                                                                         |
| font-list (https://github.com/oldj/node-font-list)                                            | MIT, Copyright (c) 2017 oldj (LICENSE file read)                              | 2.1.0                                                                                               | bundled npm dependency (spec 048, task 7): lists the font families installed on this computer, in the main process only; macOS uses a small helper program in `libs/darwin/`, Windows PowerShell or VBScript, Linux `fc-list`; unpacked from the asar archive                                                                            |
| fontkit (https://github.com/foliojs/fontkit)                                                  | MIT (package.json licence field; the npm package has no LICENSE file)         | 2.0.4                                                                                               | bundled npm dependency (spec 048, task 7): reads the family name and glyph coverage of ttf, otf and woff2 files; also used by Hyperframes; @types/fontkit 2.0.9 (MIT) is dev only                                                                                                                                                        |
| Fontsource (https://github.com/fontsource/fontsource)                                         | MIT (the project); each font keeps its own licence                            | files fetched on demand from `cdn.jsdelivr.net/fontsource/fonts/<id>@latest/latin-400-normal.woff2` | data and downloaded font files (spec 048, task 7): a curated list of about 100 families in `src/main/fonts/catalogue.ts`, licence and category checked against `api.fontsource.org/v1/fonts` on 2026-12-10. Only OFL-1.1, Apache-2.0 and UFL-1.0 are allowed; a downloaded file is stored in the user's session or kit, never in the app |
| Matt Pocock's agent skills (https://github.com/mattpocock/skills) | MIT, Copyright (c) 2026 Matt Pocock | commit 9169c92c5e536f285f006f878095963b4afc675e (see `skills-lock.json`) | development only: agent skills copied into `.claude/skills/` for contributors' coding agents; not part of the app; licence copy in `.claude/skills/LICENSE-mattpocock-skills` |
| three.js (https://github.com/mrdoob/three.js) | MIT (LICENSE read) | 0.187.0 (devDependency) | built into `resources/composition-libs/three.js` (window.THREE) and copied into a composition by `video_write` libs (spec 061 S2, ADR 0029); licence copy `LICENSE-three` beside it |
| lottie-web (https://github.com/airbnb/lottie-web) | MIT (LICENSE.md read) | 5.13.0 (devDependency) | its minified browser build copied to `resources/composition-libs/lottie.js` (window.lottie); licence copy `LICENSE-lottie` (spec 061 S2, ADR 0029) |
| d3 (https://github.com/d3/d3) | ISC (LICENSE read) | 7.9.2 (devDependency) | its minified browser build copied to `resources/composition-libs/d3.js` (window.d3); licence copy `LICENSE-d3` (spec 061 S2, ADR 0029) |
| anime.js (https://github.com/juliangarnier/anime) | MIT (LICENSE.md read) | 3.2.2 (devDependency; v3 because HyperFrames reads `anime.running`) | its minified build copied to `resources/composition-libs/animejs.js` (window.anime); licence copy `LICENSE-animejs` (spec 061 S2, ADR 0029) |
| font-list                                                                                     | 2.1.0                                                                         | MIT                                                                                                 | bundled npm dependency (direct)                                                                                                                                                                                                                                                                                                          |

## Notes on items that need a reader

- **Not used: @adobe/leonardo-contrast-colors (spec 049).** The package is Apache-2.0, but its dependency `apca-w3` 0.1.9 has the licence "Limited W3 License" and that package depends on `colorparsley` 0.1.8, which is AGPL-3.0 (read in the installed `package.json` and `LICENSE.md` on 2026-12-10). ADR 0005 and 0015 forbid linking GPL-family code, so the contrast fit is written with culori (OKLCH lightness search measured with `contrast.ts`) instead.
- **@material/material-color-utilities** (Apache-2.0, LICENSE re-read) is bundled into the main process by `electron.vite.config.ts` because its published ESM uses extensionless imports that Node cannot load.
- **Electron 45.6.1 (MIT).** `electron` is a dev dependency, but its runtime is what a packager would ship. The npm licence field says MIT (checked with `npm view`). The runtime folder also carries Chromium's third-party licence file; that folder is downloaded by Electron's install script and is not in this checkout, so what it contains is **unverified**. See `docs/RELEASE-CHECKLIST.md`.
- **sharp and libvips (LGPL-3.0-or-later).** sharp 0.35.6 (Apache-2.0) comes in through Hyperframes, and its platform packages carry libvips. Verified by listing the npm tarball of `@img/sharp-win32-x64` 0.35.6: it contains `lib/libvips-42.dll`, `lib/libvips-cpp-8.18.8.dll` and `lib/sharp-win32-x64-0.35.6.node`, so libvips is a separate dynamic library on Windows. On macOS `@img/sharp-libvips-darwin-x64` holds `lib/libvips-cpp.8.18.8.dylib`. We modify none of it. The registry licence field of `@img/sharp-win32-x64` is "Apache-2.0 AND LGPL-3.0-or-later" and of `@img/sharp-wasm32` "Apache-2.0 AND LGPL-3.0-or-later AND MIT". The source offer and relinking rights are a legal-review item.
- **Packages without a licence file.** Twelve installed packages publish no licence file (only a licence field in `package.json`). NOTICE says so for each of them instead of inventing text. No installed package ships its own `NOTICE` file (checked), so there is no upstream Apache NOTICE text to carry.
- **Browser engine** is the Chrome for Testing headless shell, recorded in its manifest as BSD-3-Clause. A Chromium build bundles many other licences, so whether that one id is complete is **unverified**.
- **Fonts and brand assets** in `docs/brand/` and the theme fonts: licences not checked here (owner item).
- **Regenerating.** `node scripts/notices.mjs` rewrites the tables below and the section of `NOTICE` after its marker line. `--refresh-platforms` re-reads the npm registry for packages that only other machines install. A test fails when the lockfile and these files disagree.

<!-- generated:start (node scripts/notices.mjs) -->

## Production dependency tree (300 packages)

Generated from `pnpm licenses list --prod --json` (packages installed on the generating machine) plus npm registry data for the packages that only other supported machines install (`scripts/platform-licences.json`). The set is the lockfile closure filtered to darwin-arm64, darwin-x64 and win32-x64. Whether `pnpm licenses` itself honours another platform is not relied on.

| Package | Version | Licence | How used |
| --- | --- | --- | --- |
| @astryxdesign/core | 0.7.19 | MIT | bundled npm dependency (direct) |
| @astryxdesign/theme-neutral | 0.7.19 | MIT | bundled npm dependency (direct) |
| @emnapi/runtime | 1.11.3 | MIT | bundled npm dependency (transitive; other platform, licence from npm registry) |
| @esbuild/darwin-arm64 | 0.28.2 | MIT | bundled npm dependency (transitive; native platform binary; other platform, licence from npm registry) |
| @esbuild/darwin-x64 | 0.28.2 | MIT | bundled npm dependency (transitive; native platform binary) |
| @esbuild/win32-x64 | 0.28.2 | MIT | bundled npm dependency (transitive; native platform binary; other platform, licence from npm registry) |
| @formatjs/fast-memoize | 3.1.7 | MIT | bundled npm dependency (transitive) |
| @formatjs/icu-messageformat-parser | 3.5.18 | MIT | bundled npm dependency (transitive) |
| @formatjs/icu-skeleton-parser | 2.1.11 | MIT | bundled npm dependency (transitive) |
| @hono/node-server | 2.1.11 | MIT | bundled npm dependency (transitive) |
| @img/colour | 1.1.0 | MIT | bundled npm dependency (transitive; native platform binary) |
| @img/sharp-darwin-arm64 | 0.35.6 | Apache-2.0 | bundled npm dependency (transitive; native platform binary; other platform, licence from npm registry) |
| @img/sharp-darwin-x64 | 0.35.6 | Apache-2.0 | bundled npm dependency (transitive; native platform binary) |
| @img/sharp-libvips-darwin-arm64 | 1.3.5 | LGPL-3.0-or-later | bundled npm dependency (transitive; native platform binary; other platform, licence from npm registry) |
| @img/sharp-libvips-darwin-x64 | 1.3.5 | LGPL-3.0-or-later | bundled npm dependency (transitive; native platform binary) |
| @img/sharp-wasm32 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later AND MIT | bundled npm dependency (transitive; native platform binary; other platform, licence from npm registry) |
| @img/sharp-win32-x64 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later | bundled npm dependency (transitive; native platform binary; other platform, licence from npm registry) |
| @jimp/bmp | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/core | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/custom | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/gif | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/jpeg | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/plugin-resize | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/png | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/tiff | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/types | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @jimp/utils | 0.22.12 | MIT | bundled npm dependency (transitive) |
| @koromix/koffi-darwin-arm64 | 3.5.0 | MIT | bundled npm dependency (transitive; other platform, licence from npm registry) |
| @koromix/koffi-darwin-x64 | 3.5.0 | MIT | bundled npm dependency (transitive) |
| @koromix/koffi-win32-x64 | 3.5.0 | MIT | bundled npm dependency (transitive; other platform, licence from npm registry) |
| @material/material-color-utilities | 0.4.0 | Apache-2.0 | bundled npm dependency (direct) |
| @mixmark-io/domino | 2.3.0 | (BSD-2-Clause AND MIT) | bundled npm dependency (transitive) |
| @modelcontextprotocol/sdk | 1.32.2 | MIT | bundled npm dependency (direct) |
| @puppeteer/browsers | 3.3.0 | Apache-2.0 | bundled npm dependency (transitive) |
| @puppeteer/browsers | 3.3.1 | Apache-2.0 | bundled npm dependency (transitive) |
| @stylexjs/stylex | 0.19.2 | MIT | bundled npm dependency (direct) |
| @swc/helpers | 0.5.24 | Apache-2.0 | bundled npm dependency (transitive) |
| @tokenizer/token | 0.3.0 | MIT | bundled npm dependency (transitive) |
| @transcribe-cpp/darwin-arm64-metal | 0.4.1 | MIT | bundled npm dependency (transitive; other platform, licence from npm registry) |
| @transcribe-cpp/darwin-x64-cpu | 0.4.1 | MIT | bundled npm dependency (transitive) |
| @transcribe-cpp/win32-x64-cpu-vulkan | 0.4.1 | MIT | bundled npm dependency (transitive; other platform, licence from npm registry) |
| @types/node | 16.9.1 | MIT | bundled npm dependency (transitive) |
| @types/node | 18.19.130 | MIT | bundled npm dependency (transitive) |
| @types/node | 26.6.11 | MIT | bundled npm dependency (transitive) |
| @types/react | 19.3.3 | MIT | bundled npm dependency (transitive) |
| @types/yauzl | 2.10.3 | MIT | bundled npm dependency (transitive) |
| @vibrant/color | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/core | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/generator | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/generator-default | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/image | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/image-browser | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/image-node | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/quantizer | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/quantizer-mmcq | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/types | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @vibrant/worker | 4.0.4 | MIT | bundled npm dependency (transitive) |
| @xmldom/xmldom | 0.9.12 | MIT | bundled npm dependency (transitive) |
| abort-controller | 3.0.0 | MIT | bundled npm dependency (transitive) |
| accepts | 2.0.0 | MIT | bundled npm dependency (transitive) |
| acorn | 8.19.0 | MIT | bundled npm dependency (transitive) |
| adm-zip | 0.6.1 | MIT | bundled npm dependency (transitive) |
| ajv | 8.20.0 | MIT | bundled npm dependency (transitive) |
| ajv-formats | 3.0.1 | MIT | bundled npm dependency (transitive) |
| ansi-regex | 6.6.0 | MIT | bundled npm dependency (transitive) |
| ansi-styles | 6.2.3 | MIT | bundled npm dependency (transitive) |
| any-base | 1.1.0 | MIT | bundled npm dependency (transitive) |
| base64-js | 1.5.1 | MIT | bundled npm dependency (transitive) |
| bmp-js | 0.1.0 | MIT | bundled npm dependency (transitive) |
| body-parser | 2.4.0 | MIT | bundled npm dependency (transitive) |
| boolbase | 2.0.0 | ISC | bundled npm dependency (transitive) |
| brotli | 1.3.3 | MIT | bundled npm dependency (transitive) |
| buffer | 5.7.1 | MIT | bundled npm dependency (transitive) |
| buffer | 6.0.3 | MIT | bundled npm dependency (transitive) |
| buffer-crc32 | 0.2.13 | MIT | bundled npm dependency (transitive) |
| buffer-crc32 | 1.0.0 | MIT | bundled npm dependency (transitive) |
| bundle-name | 4.1.1 | MIT | bundled npm dependency (transitive) |
| bytes | 3.1.2 | MIT | bundled npm dependency (transitive) |
| call-bind-apply-helpers | 1.0.2 | MIT | bundled npm dependency (transitive) |
| call-bound | 1.0.4 | MIT | bundled npm dependency (transitive) |
| chromium-bidi | 157.0.8090-0 | Apache-2.0 | bundled npm dependency (transitive) |
| citty | 0.2.2 | MIT | bundled npm dependency (transitive) |
| cliui | 9.0.1 | ISC | bundled npm dependency (transitive) |
| clone | 2.1.2 | MIT | bundled npm dependency (transitive) |
| commander | 12.1.0 | MIT | bundled npm dependency (transitive) |
| compare-versions | 6.1.1 | MIT | bundled npm dependency (transitive) |
| content-disposition | 2.0.1 | MIT | bundled npm dependency (transitive) |
| content-type | 1.0.5 | MIT | bundled npm dependency (transitive) |
| content-type | 2.1.0 | MIT | bundled npm dependency (transitive) |
| cookie | 0.7.2 | MIT | bundled npm dependency (transitive) |
| cookie-signature | 1.2.2 | MIT | bundled npm dependency (transitive) |
| cors | 2.8.6 | MIT | bundled npm dependency (transitive) |
| cross-spawn | 7.1.2 | MIT | bundled npm dependency (transitive) |
| css-select | 7.0.0 | BSD-2-Clause | bundled npm dependency (transitive) |
| css-tree | 3.2.1 | MIT | bundled npm dependency (direct) |
| css-what | 8.1.0 | BSD-2-Clause | bundled npm dependency (transitive) |
| cssomnom | 0.1.12 | Apache-2.0 | bundled npm dependency (transitive) |
| csstype | 3.2.4 | MIT | bundled npm dependency (transitive) |
| culori | 4.0.2 | MIT | bundled npm dependency (direct) |
| debug | 4.4.3 | MIT | bundled npm dependency (transitive) |
| default-browser | 5.5.1 | MIT | bundled npm dependency (transitive) |
| default-browser-id | 5.0.1 | MIT | bundled npm dependency (transitive) |
| define-lazy-prop | 3.0.0 | MIT | bundled npm dependency (transitive) |
| defuddle | 0.19.13 | MIT | bundled npm dependency (direct) |
| depd | 2.0.0 | MIT | bundled npm dependency (transitive) |
| detect-libc | 2.1.2 | Apache-2.0 | bundled npm dependency (transitive) |
| devtools-protocol | 0.0.1724436 | BSD-3-Clause | bundled npm dependency (transitive) |
| dfa | 1.2.0 | MIT | bundled npm dependency (transitive) |
| dom-serializer | 2.0.0 | MIT | bundled npm dependency (transitive) |
| dom-serializer | 3.2.0 | MIT | bundled npm dependency (transitive) |
| domelementtype | 2.3.0 | BSD-2-Clause | bundled npm dependency (transitive) |
| domelementtype | 3.0.0 | BSD-2-Clause | bundled npm dependency (transitive) |
| domhandler | 5.0.3 | BSD-2-Clause | bundled npm dependency (transitive) |
| domhandler | 6.0.1 | BSD-2-Clause | bundled npm dependency (transitive) |
| domutils | 3.2.2 | BSD-2-Clause | bundled npm dependency (transitive) |
| domutils | 4.1.2 | BSD-2-Clause | bundled npm dependency (transitive) |
| dunder-proto | 1.0.1 | MIT | bundled npm dependency (transitive) |
| ee-first | 1.1.1 | MIT | bundled npm dependency (transitive) |
| emoji-regex | 10.6.0 | MIT | bundled npm dependency (transitive) |
| encodeurl | 2.0.3 | MIT | bundled npm dependency (transitive) |
| end-of-stream | 1.4.5 | MIT | bundled npm dependency (transitive) |
| entities | 4.5.0 | BSD-2-Clause | bundled npm dependency (transitive) |
| entities | 7.0.1 | BSD-2-Clause | bundled npm dependency (transitive) |
| entities | 9.0.0 | BSD-2-Clause | bundled npm dependency (transitive) |
| es-define-property | 1.0.1 | MIT | bundled npm dependency (transitive) |
| es-errors | 1.3.0 | MIT | bundled npm dependency (transitive) |
| es-object-atoms | 1.1.2 | MIT | bundled npm dependency (transitive) |
| esbuild | 0.28.2 | MIT | bundled npm dependency (transitive) |
| escalade | 3.2.0 | MIT | bundled npm dependency (transitive) |
| escape-html | 1.0.3 | MIT | bundled npm dependency (transitive) |
| etag | 1.8.1 | MIT | bundled npm dependency (transitive) |
| event-target-shim | 5.0.1 | MIT | bundled npm dependency (transitive) |
| events | 3.3.0 | MIT | bundled npm dependency (transitive) |
| eventsource | 3.0.7 | MIT | bundled npm dependency (transitive) |
| eventsource-parser | 3.1.1 | MIT | bundled npm dependency (transitive) |
| exif-parser | 0.1.12 | MIT | bundled npm dependency (transitive) |
| express | 5.3.0 | MIT | bundled npm dependency (transitive) |
| express-rate-limit | 8.7.5 | MIT | bundled npm dependency (transitive) |
| extract-zip | 2.0.1 | BSD-2-Clause | bundled npm dependency (direct) |
| fast-deep-equal | 3.1.3 | MIT | bundled npm dependency (transitive) |
| fast-uri | 3.1.9 | BSD-3-Clause | bundled npm dependency (transitive) |
| fd-slicer | 1.1.0 | MIT | bundled npm dependency (transitive) |
| file-type | 16.5.4 | MIT | bundled npm dependency (transitive) |
| finalhandler | 2.1.1 | MIT | bundled npm dependency (transitive) |
| font-list | 2.1.0 | MIT | bundled npm dependency (direct) |
| fontkit | 2.0.4 | MIT | bundled npm dependency (direct) |
| forwarded | 0.2.0 | MIT | bundled npm dependency (transitive) |
| fresh | 2.0.0 | MIT | bundled npm dependency (transitive) |
| function-bind | 1.1.2 | MIT | bundled npm dependency (transitive) |
| get-caller-file | 2.0.5 | ISC | bundled npm dependency (transitive) |
| get-east-asian-width | 1.7.0 | MIT | bundled npm dependency (transitive) |
| get-intrinsic | 1.3.0 | MIT | bundled npm dependency (transitive) |
| get-proto | 1.0.1 | MIT | bundled npm dependency (transitive) |
| get-stream | 5.2.0 | MIT | bundled npm dependency (transitive) |
| gifwrap | 0.10.1 | MIT | bundled npm dependency (transitive) |
| giget | 3.3.1 | MIT | bundled npm dependency (transitive) |
| gopd | 1.2.0 | MIT | bundled npm dependency (transitive) |
| has-symbols | 1.1.0 | MIT | bundled npm dependency (transitive) |
| hasown | 2.0.4 | MIT | bundled npm dependency (transitive) |
| hono | 4.13.23 | MIT | bundled npm dependency (transitive) |
| html-escaper | 3.0.3 | MIT | bundled npm dependency (transitive) |
| htmlparser2 | 10.1.0 | MIT | bundled npm dependency (transitive) |
| http-errors | 2.0.1 | MIT | bundled npm dependency (transitive) |
| hyperframes | 0.10.25 | Apache-2.0 | bundled npm dependency (direct) |
| iconv-lite | 0.7.3 | MIT | bundled npm dependency (transitive) |
| ieee754 | 1.2.1 | BSD-3-Clause | bundled npm dependency (transitive) |
| ignore | 5.3.2 | MIT | bundled npm dependency (transitive) |
| image-q | 4.0.0 | MIT | bundled npm dependency (transitive) |
| inherits | 2.0.4 | ISC | bundled npm dependency (transitive) |
| intl-messageformat | 11.2.15 | BSD-3-Clause | bundled npm dependency (transitive) |
| ip-address | 10.7.7 | MIT | bundled npm dependency (transitive) |
| ipaddr.js | 1.9.1 | MIT | bundled npm dependency (transitive) |
| is-docker | 3.0.0 | MIT | bundled npm dependency (transitive) |
| is-inside-container | 1.0.0 | MIT | bundled npm dependency (transitive) |
| is-promise | 4.0.0 | MIT | bundled npm dependency (transitive) |
| is-wsl | 3.1.1 | MIT | bundled npm dependency (transitive) |
| isexe | 2.0.0 | ISC | bundled npm dependency (transitive) |
| isomorphic-fetch | 3.0.0 | MIT | bundled npm dependency (transitive) |
| jose | 6.3.0 | MIT | bundled npm dependency (transitive) |
| jpeg-js | 0.4.4 | BSD-3-Clause | bundled npm dependency (transitive) |
| json-schema-traverse | 1.0.0 | MIT | bundled npm dependency (transitive) |
| json-schema-typed | 8.0.2 | BSD-2-Clause | bundled npm dependency (transitive) |
| koffi | 3.5.0 | MIT | bundled npm dependency (transitive) |
| linkedom | 0.18.15 | ISC | bundled npm dependency (direct) |
| lucide-react | 1.88.0 | ISC | bundled npm dependency (transitive) |
| math-intrinsics | 1.1.0 | MIT | bundled npm dependency (transitive) |
| mathml-to-latex | 1.8.0 | MIT | bundled npm dependency (transitive) |
| mdn-data | 2.27.1 | CC0-1.0 | bundled npm dependency (transitive) |
| media-typer | 1.1.1 | MIT | bundled npm dependency (transitive) |
| merge-descriptors | 2.0.0 | MIT | bundled npm dependency (transitive) |
| mime-db | 1.54.0 | MIT | bundled npm dependency (transitive) |
| mime-types | 3.0.2 | MIT | bundled npm dependency (transitive) |
| minisearch | 7.2.0 | MIT | bundled npm dependency (direct) |
| mitt | 3.0.1 | MIT | bundled npm dependency (transitive) |
| modern-tar | 0.8.7 | MIT | bundled npm dependency (transitive) |
| ms | 2.1.3 | MIT | bundled npm dependency (transitive) |
| nanoid | 3.3.20 | MIT | bundled npm dependency (transitive) |
| negotiator | 1.1.0 | MIT | bundled npm dependency (transitive) |
| node-fetch | 2.7.0 | MIT | bundled npm dependency (transitive) |
| node-vibrant | 4.0.4 | MIT | bundled npm dependency (direct) |
| nth-check | 3.0.1 | BSD-2-Clause | bundled npm dependency (transitive) |
| object-assign | 4.1.1 | MIT | bundled npm dependency (transitive) |
| object-inspect | 1.14.0 | MIT | bundled npm dependency (transitive) |
| omggif | 1.0.10 | MIT | bundled npm dependency (transitive) |
| on-finished | 2.4.2 | MIT | bundled npm dependency (transitive) |
| once | 1.4.0 | ISC | bundled npm dependency (transitive) |
| open | 10.2.0 | MIT | bundled npm dependency (transitive) |
| pako | 0.2.9 | MIT | bundled npm dependency (transitive) |
| pako | 1.0.11 | (MIT AND Zlib) | bundled npm dependency (transitive) |
| parseurl | 1.3.3 | MIT | bundled npm dependency (transitive) |
| path-key | 3.1.1 | MIT | bundled npm dependency (transitive) |
| path-to-regexp | 8.4.2 | MIT | bundled npm dependency (transitive) |
| peek-readable | 4.1.0 | MIT | bundled npm dependency (transitive) |
| pend | 1.2.0 | MIT | bundled npm dependency (transitive) |
| picocolors | 1.1.1 | ISC | bundled npm dependency (transitive) |
| pixelmatch | 4.0.2 | ISC | bundled npm dependency (transitive) |
| pkce-challenge | 5.0.2 | MIT | bundled npm dependency (transitive) |
| pngjs | 3.4.0 | MIT | bundled npm dependency (transitive) |
| pngjs | 6.0.0 | MIT | bundled npm dependency (transitive) |
| poline | 0.13.1 | MIT | bundled npm dependency (direct) |
| postcss | 8.5.34 | MIT | bundled npm dependency (transitive) |
| process | 0.11.10 | MIT | bundled npm dependency (transitive) |
| proxy-addr | 2.0.8 | MIT | bundled npm dependency (transitive) |
| pump | 3.0.4 | MIT | bundled npm dependency (transitive) |
| puppeteer-core | 25.19.0 | Apache-2.0 | bundled npm dependency (transitive) |
| qs | 6.17.1 | BSD-3-Clause | bundled npm dependency (transitive) |
| rampensau | 2.4.0 | MIT | bundled npm dependency (direct) |
| range-parser | 1.3.0 | MIT | bundled npm dependency (transitive) |
| raw-body | 3.0.2 | MIT | bundled npm dependency (transitive) |
| react | 19.3.1 | MIT | bundled npm dependency (direct) |
| react-dom | 19.3.1 | MIT | bundled npm dependency (direct) |
| readable-stream | 4.8.0 | MIT | bundled npm dependency (transitive) |
| readable-web-to-node-stream | 3.0.4 | MIT | bundled npm dependency (transitive) |
| regenerator-runtime | 0.13.11 | MIT | bundled npm dependency (transitive) |
| require-from-string | 2.0.2 | MIT | bundled npm dependency (transitive) |
| restructure | 3.0.2 | MIT | bundled npm dependency (transitive) |
| robots-parser | 3.1.2 | MIT | bundled npm dependency (direct) |
| router | 2.3.0 | MIT | bundled npm dependency (transitive) |
| run-applescript | 7.1.0 | MIT | bundled npm dependency (transitive) |
| safe-buffer | 5.2.1 | MIT | bundled npm dependency (transitive) |
| safer-buffer | 2.1.2 | MIT | bundled npm dependency (transitive) |
| scheduler | 0.28.0 | MIT | bundled npm dependency (transitive) |
| semver | 7.8.6 | ISC | bundled npm dependency (transitive) |
| send | 1.2.1 | MIT | bundled npm dependency (transitive) |
| serve-static | 2.2.1 | MIT | bundled npm dependency (transitive) |
| setprototypeof | 1.2.0 | ISC | bundled npm dependency (transitive) |
| sharp | 0.35.6 | Apache-2.0 | bundled npm dependency (transitive) |
| shebang-command | 2.0.0 | MIT | bundled npm dependency (transitive) |
| shebang-regex | 3.0.0 | MIT | bundled npm dependency (transitive) |
| side-channel | 1.1.1 | MIT | bundled npm dependency (transitive) |
| side-channel-list | 1.0.1 | MIT | bundled npm dependency (transitive) |
| side-channel-map | 1.0.1 | MIT | bundled npm dependency (transitive) |
| side-channel-weakmap | 1.0.2 | MIT | bundled npm dependency (transitive) |
| source-map-js | 1.3.0 | BSD-3-Clause | bundled npm dependency (transitive) |
| statuses | 2.0.2 | MIT | bundled npm dependency (transitive) |
| string_decoder | 1.4.0 | MIT | bundled npm dependency (transitive) |
| string-width | 7.2.0 | MIT | bundled npm dependency (transitive) |
| string-width | 8.3.0 | MIT | bundled npm dependency (transitive) |
| strip-ansi | 7.2.0 | MIT | bundled npm dependency (transitive) |
| strtok3 | 6.3.0 | MIT | bundled npm dependency (transitive) |
| styleq | 0.2.1 | MIT | bundled npm dependency (transitive) |
| temml | 0.13.5 | MIT | bundled npm dependency (transitive) |
| timm | 1.7.1 | MIT | bundled npm dependency (transitive) |
| tiny-inflate | 1.0.3 | MIT | bundled npm dependency (transitive) |
| tinycolor2 | 1.6.0 | MIT | bundled npm dependency (transitive) |
| toidentifier | 1.0.1 | MIT | bundled npm dependency (transitive) |
| token-types | 4.2.1 | MIT | bundled npm dependency (transitive) |
| tr46 | 0.0.3 | MIT | bundled npm dependency (transitive) |
| transcribe-cpp | 0.4.1 | MIT | bundled npm dependency (direct) |
| tslib | 2.9.1 | 0BSD | bundled npm dependency (transitive; other platform, licence from npm registry) |
| turndown | 7.2.5 | MIT | bundled npm dependency (transitive) |
| type-is | 2.1.0 | MIT | bundled npm dependency (transitive) |
| typed-query-selector | 2.12.4 | MIT | bundled npm dependency (transitive) |
| uhyphen | 0.2.0 | ISC | bundled npm dependency (transitive) |
| undici | 8.13.0 | MIT | bundled npm dependency (transitive) |
| undici-types | 5.26.5 | MIT | bundled npm dependency (transitive) |
| undici-types | 8.9.0 | MIT | bundled npm dependency (transitive) |
| unicode-properties | 1.4.1 | MIT | bundled npm dependency (transitive) |
| unicode-trie | 2.0.0 | MIT | bundled npm dependency (transitive) |
| unpipe | 1.0.0 | MIT | bundled npm dependency (transitive) |
| utif2 | 4.1.0 | MIT | bundled npm dependency (transitive) |
| vary | 1.1.2 | MIT | bundled npm dependency (transitive) |
| webdriver-bidi-protocol | 1.0.2 | Apache-2.0 | bundled npm dependency (transitive) |
| webidl-conversions | 3.0.1 | BSD-2-Clause | bundled npm dependency (transitive) |
| whatwg-fetch | 3.6.20 | MIT | bundled npm dependency (transitive) |
| whatwg-url | 5.0.0 | MIT | bundled npm dependency (transitive) |
| which | 2.0.2 | ISC | bundled npm dependency (transitive) |
| wrap-ansi | 9.0.2 | MIT | bundled npm dependency (transitive) |
| wrappy | 1.0.2 | ISC | bundled npm dependency (transitive) |
| ws | 8.23.1 | MIT | bundled npm dependency (transitive) |
| wsl-utils | 0.1.0 | MIT | bundled npm dependency (transitive) |
| y18n | 5.0.8 | ISC | bundled npm dependency (transitive) |
| yaml | 2.9.1 | ISC | bundled npm dependency (direct) |
| yargs | 18.2.0 | MIT | bundled npm dependency (transitive) |
| yargs-parser | 22.0.0 | ISC | bundled npm dependency (transitive) |
| yauzl | 2.10.0 | MIT | bundled npm dependency (transitive) |
| yauzl | 3.4.0 | MIT | bundled npm dependency (transitive) |
| yazl | 3.3.1 | MIT | bundled npm dependency (direct) |
| zod | 4.6.7 | MIT | bundled npm dependency (direct) |
| zod-to-json-schema | 3.25.2 | ISC | bundled npm dependency (transitive) |

## Downloaded programs (not bundled, ADR 0015 and 0017)

Taken from the module manifests in `src/main/modules/manifests/`. The user downloads these at Setup; they run as separate processes.

| Package | Version | Licence | How used |
| --- | --- | --- | --- |
| Browser engine (browser) | 158.0.8127.107 | BSD-3-Clause | downloaded program, source https://googlechromelabs.github.io/chrome-for-testing/ |
| ffmpeg (ffmpeg) | 6.1.1 | GPL-3.0-or-later | downloaded program, source https://github.com/eugeneware/ffmpeg-static/releases/tag/b6.1.1 |
| ffprobe (ffprobe) | 6.1.1 | GPL-3.0-or-later | downloaded program, source https://github.com/eugeneware/ffmpeg-static/releases/tag/b6.1.1 |
| Speech runtime (speech-runtime) | 3.11.18.1 | PSF-2.0 (Python); MIT, BSD, Apache-2.0 and MPL-2.0 packages; GPL-3.0 phonemizer and eSpeak NG (espeakng-loader) run only as separate downloaded programs | downloaded program, source https://github.com/astral-sh/python-build-standalone/releases/tag/20261201 |
| Voice engine (voice-engine) | 0.1.7 | MIT (Chatterbox code and weights); PSF-2.0 (Python); MIT, BSD, Apache-2.0, ISC and MPL-2.0 packages; LGPL-2.1-or-later soxr (https://github.com/dofuuz/python-soxr) as a separate downloaded wheel the user can replace | downloaded program, source https://github.com/resemble-ai/chatterbox |
| Voice pack (voice-pack) | 1.0.0 | Unconfirmed: sample provenance pending owner | downloaded program, source https://github.com/hassanprodeveloper/Motionwright/releases/tag/voice-pack-1.0.0 |
| Whisper small (English) (whisper-small-en) | 1.0.0 | MIT | downloaded program, source https://huggingface.co/Systran/faster-whisper-small.en/tree/d1d751a5f8271d482d14ca55d9e2deeebbae577f |

Speech runtime wheels (name version, from the manifest; per-wheel licences are NOT recorded in the manifest and are unverified): anyio 4.16.0, attrs 26.1.0, av 18.1.1, click 8.5.1, cloudpickle 3.1.3, coloredlogs 15.0.1, ctranslate2 4.9.2, dlinfo 2.0.0, espeakng_loader 0.2.4, faster_whisper 1.2.1, filelock 4.3.3, flatbuffers 25.12.19, fsspec 2026.9.0, h11 0.16.0, hf_xet 1.8.2, httpcore2 2.18.1, httpx2 2.18.1, huggingface_hub 2.6.0, humanfriendly 10.1, idna 3.21, joblib 1.6.0, mpmath 1.3.0, numpy 2.2.6, onnxruntime 1.23.2, packaging 26.4, phonemizer 3.6.0, protobuf 7.36.2, pyyaml 6.0.4, sympy 1.14.0, tokenizers 0.23.3, tqdm 4.70.1, truststore 0.10.5, typing_extensions 4.16.0.

<!-- generated:end -->
