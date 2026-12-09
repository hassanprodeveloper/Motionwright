---
id: 018
title: Release preparation (no release)
status: done # draft | approved | in-progress | done
---

## Goal

Everything needed to release later is in the repository, tested and documented, and nothing is released: packaging configuration, third-party licence notices, the app's own licence, README and contributor guide, disabled CI workflow files, a copy-diagnostics action, and a recorded list of legal questions, while `pnpm build` still compiles and no bundle, installer, signature, publication or release is ever created.

## Binding limit (owner directive, final, `docs/DECISIONS-FOR-REVIEW.md`)

The repository is private and unconfigured. This slice is **preparation only: configuration, documents and checks.** It must not run a packager, create an app bundle, installer, archive or disk image, sign, notarize, publish, tag, draft or create a release, add secrets, or enable a workflow. Running `pnpm build` (electron-vite compile) to check it compiles is allowed. Where the roadmap text for slice 18 says "signed, installable app", "first-run test on clean machines" or "release automation", those parts are **deferred to the owner** and listed under Out of scope, not built here.

## Rules taken from ADRs (not open)

ADR 0005 point 7: the app licence must be compatible with everything it bundles, "MIT or Apache-2.0", decided before the first public release; point 9: borrowed work is credited in `NOTICE`. ADR 0015 and 0017: ffmpeg and the speech runtime (GPL pieces) are separately downloaded programs, never bundled; both ADRs say the final licensing audit with legal advice happens in this slice. ADR 0018: upstream attribution kept in `docs/THIRD-PARTY.md`, versions pinned. ADR 0006: macOS (Apple Silicon and Intel) and Windows x64; "copy diagnostics" action. ADR 0002 and 0004: no accounts, no servers of ours, no credentials stored. Architecture section 9: diagnostics hold versions, health results and recent errors, no file contents. CLAUDE.md "Don't touch": `pnpm-lock.yaml`, `out/`, `release/`, and the Electron security flags in `src/main/window.ts`.

## Facts checked (2026-12-09)

- **Official packaging tool.** Electron's own packaging tutorial (https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging) recommends **Electron Forge** and does not mention electron-builder. electron-builder is a community tool, not the official one. electron-vite's guide (https://electron-vite.org/guide/distribution) presents electron-builder as the main option and Forge as an alternative, and its sample config unpacks `resources/**`, `*.node` and `*.exe`.
- **Repository state.** `package.json` has no `license`, `author` or `repository` fields and `"private": true`; there is no `LICENSE`, `NOTICE`, `.github/`, or `CONTRIBUTING.md`; `README.md` says "installer packaging (electron-builder install hung during starter setup; add when needed)". `build/` already holds icons (`icon.icns`, `icon.ico`, `icon.png`) and NSIS-style images (`installerHeader.bmp`, `installerSidebar.bmp`, `background*.png`). `docs/THIRD-PARTY.md` is an empty table.
- **Hyperframes and asar.** The app runs Hyperframes as a child process: `process.execPath` with `ELECTRON_RUN_AS_NODE=1` and the script path `join(app.getAppPath(), 'node_modules', 'hyperframes', 'bin/hyperframes.mjs')` (`src/main/modules/wire.ts`). In a packaged app `getAppPath()` points inside `app.asar`. Electron's asar page (https://www.electronjs.org/docs/latest/tutorial/asar-archives) says only `execFile` can run binaries inside an archive, native module libraries need unpacking, and unpacked files live in `app.asar.unpacked` next to the archive. It does not say how `ELECTRON_RUN_AS_NODE` children read the archive: **unverified**, so the plan unpacks and points at the unpacked copy.
- **Native pieces in the production dependency tree** (`pnpm licenses list --prod`, darwin-x64 only; other platforms pull other optional packages, **not yet listed**): Hyperframes 0.10.25 (Apache-2.0) with `esbuild` (platform binary), `puppeteer-core`, and `sharp` 0.35.6 with `@img/sharp-darwin-x64` (a `.node` file) and `@img/sharp-libvips-darwin-x64` (LGPL-3.0-or-later). Production licence counts here: MIT 149, ISC 14, Apache-2.0 9, BSD-3-Clause 5, BSD-2-Clause 2, CC0-1.0 1, LGPL-3.0-or-later 1 (181 packages). Development-only licences seen: MPL-2.0 (`lightningcss`), CC-BY-4.0 (`caniuse-lite`), BlueOak-1.0.0, MIT-0, 0BSD. No GPL or AGPL package is in the tree.
- **electron-builder.** npm `latest` is 26.18.0 (published 2026-10-20), `v26` tag 26.18.1 (2026-10-26), `next` 27.0.0-alpha.17 (2026-12-06); licence MIT (npm and GitHub). Its published `app-builder-lib@26.18.0` ships `scheme.json` (JSON Schema draft-07, 90 top-level options including `asar`, `asarUnpack`, `files`, `extraResources`, `mac`, `win`, `nsis`, `dmg`, `publish`, `npmRebuild`). Its docs on GitHub `master` (which describe v27, not the installable v26) state: "Publishing is not performed automatically" and that in v26 and earlier "electron-builder auto-detected when to publish based on CI environment conditions ... As of v27 this implicit behavior is removed". So with v26 a CI run with a tag or a `GH_TOKEN` can publish unless `--publish never` or `publish: null` is set. v27 renames macOS signing options into `mac.sign`; v26's schema still has `mac.identity`, `hardenedRuntime`, `notarize`. Docs for v26 specifically were **not fetched** (the docs site did not render); config keys below are checked only against the v26 `scheme.json`.
- **GitHub Actions.** `workflow_dispatch` is the manual trigger; the workflow file must exist on the default branch to run, and runs only when dispatched (https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows). Latest releases of the actions we would use (MIT): `actions/checkout` v7.0.1, `actions/setup-node` v7.2.0, `pnpm/action-setup` v6.1.1, `actions/upload-artifact` v7.0.2.

## Proposed app licence (decision 1, needs owner approval): Apache-2.0

Reasoning from the dependency licences:

- Everything bundled is permissive except one LGPL native library (`sharp-libvips`), which is a separate dynamic library, not linked into our code, and is the same under either choice. No GPL or AGPL is bundled (ADR 0005, 0015, 0017 keep it so).
- Our most important dependency, Hyperframes, and Electron's toolchain neighbours are split MIT and Apache-2.0 (Hyperframes Apache-2.0; Electron, React, Zod, Astryx MIT). Apache-2.0 for the app is compatible with all of them; MIT is too.
- Apache-2.0 gives users and contributors an **explicit patent licence** and a patent-retaliation clause. A project that drives rendering, audio and ML runtimes and takes outside contributions benefits from it; MIT is silent on patents.
- Apache-2.0 has a built-in **NOTICE file mechanism**, which this project already uses by name (ADR 0005 point 9, 0015, 0017). Upstream Apache-2.0 notices (Hyperframes and others) must be carried anyway.
- Costs: slightly longer licence text and a requirement to state changes in modified files. Both are small. Apache-2.0 is not compatible with GPL-2.0-only, but we never combine with GPL code (separate programs only), so this does not bite.
- ADR 0017 says `speech.py` is "our own MIT code"; it would be relicensed to match the app (the owner is the only author so far, so no third-party consent is needed). A task amends the ADR.
- If the owner prefers the shortest licence and does not want the patent clause, MIT is acceptable; nothing else in this spec depends on the choice except the licence file and `package.json` field.

## User stories

- As the owner, I want release configuration and documents ready and checked, so that a release later is a decision and not a project.
- As a contributor, I want a README and contributor guide, so that I can build, test and send a change.
- As a user reporting a bug, I want to copy diagnostics without private content, so that a maintainer can help.
- As a reviewer, I want the legal questions listed, so that nothing is shipped by accident.

## Acceptance criteria

- [x] **No artifacts:** no script, workflow or test runs `electron-builder`, `electron-forge`, `electron-packager`, `asar pack`, `codesign`, `notarytool`, `signtool`, `gh release`, `npm publish` or `git tag`. A test scans `package.json` scripts, `.github/workflows/*` and `scripts/*` for those words and fails if found. `release/` stays empty and ignored.
- [x] **Packaging config only:** `electron-builder.yml` at the repo root with `appId`, `productName`, `directories` (`buildResources: build`, `output: release`), `files`, `asar: true`, `asarUnpack`, `npmRebuild: false`, `publish: null`, `mac` (dmg and zip for `arm64` and `x64`, `identity: null`, `hardenedRuntime: false` while unsigned), `win` (nsis for `x64`), `nsis` images from `build/`. A test validates the file against `app-builder-lib/scheme.json` with `ajv` and fails on unknown keys (**no packager is executed**, only a JSON Schema check). A test asserts `publish` is null and that no token, certificate path or secret name appears in the file.
- [x] **asar plan:** `asarUnpack` lists the Hyperframes package and everything it needs at run time that is a native binary or is run as a file: `node_modules/hyperframes/**`, `node_modules/**/*.node`, the `esbuild` platform package, `sharp` and `@img/**` (including the libvips dynamic library), `resources/**`. Because the real unpack list cannot be proven without packaging, the file is derived and tested from the installed tree (task 4: a test lists native files under `node_modules` for the current platform and fails when one is not covered by a pattern). A pure `resolveBundledPath(appPath)` replaces `app.asar` with `app.asar.unpacked` for the Hyperframes script path and is tested (`modules/wire.ts` uses it); unpacking not working in a real package is recorded as **unverified until the owner runs a package**.
- [x] **Package metadata:** `package.json` gains `license`, `author`, `homepage`, `repository` (the owner fills the URL; placeholder text is not committed), `description` stays; `"private": true` stays so `npm publish` cannot succeed; `version` stays 0.1.0 (no bump). A test checks `license` equals the `LICENSE` file's SPDX id.
- [x] **Third-party notices:** `pnpm licenses list --prod --json` is turned by `scripts/notices.mjs` (pure formatter in the same folder, tested) into `docs/THIRD-PARTY.md` (table: name, version, SPDX licence, how used) and a `NOTICE` text (name, copyright line when present in the package, licence text read from the package folder). Downloaded programs are rows with "downloaded program" (ffmpeg, ffprobe, Python build, wheels, models, browser) taken from the module manifests, with licence and source URL. A test fails when a production dependency has no licence, an unknown licence id, or a licence on the deny list (`GPL-*`, `AGPL-*`, `SSPL-*`, `CC-BY-NC-*`) unless it is in an explicit, commented allowlist. `LGPL-3.0-or-later` appears once, for `sharp-libvips`, with a note that it is an unmodified separate library and where its source is (upstream URL; to be confirmed by legal review).
- [x] **All three platforms listed:** the notice generator is run with `supportedArchitectures` for `darwin-arm64`, `darwin-x64` and `win32-x64` so the table is not limited to the machine it was generated on. Whether `pnpm licenses` honours that setting is **unverified**; the fallback is generating on each platform in the manual CI workflow and merging by name and version.
- [x] **Licence files:** `LICENSE` (the chosen licence text, with the owner's copyright line as the owner gives it) and `NOTICE` exist; ADR 0005 point 7 is closed by a new short ADR (0019 app licence). Style packs and brand assets: a note records that style packs are original text (ADR 0005 note) and that `docs/brand/` licence is the owner's choice (**open**, not assumed).
- [x] **README and CONTRIBUTING:** `README.md` rewritten for people (what it is, status "pre-release, not yet distributed", requirements: Claude Code subscription, macOS or Windows, disk numbers from spec 008; how to run from source; where data lives; privacy: all local, text goes to Claude and web search; licence). `CONTRIBUTING.md`: setup (`pnpm install`, `pnpm dev`, `pnpm check`), SDD workflow pointer, Conventional Commits, reuse-before-build rule, how to propose a module (ADR 0003, licence gate), security flags not to touch, code of conduct pointer if one exists. `.github/ISSUE_TEMPLATE/bug.yml` asks for the diagnostics text. No claims about installers or downloads.
- [x] **CI files, disabled by design:** `.github/workflows/check.yml` (typecheck, lint, test, build) and `.github/workflows/package.yml` exist, both with only `workflow_dispatch` as trigger (no `push`, `pull_request`, `schedule` or `release` events), `permissions: contents: read`, pinned action versions from the list above, no `secrets.*`, no `GH_TOKEN`, no upload to a release, `--publish never` in any packaging step, and the packaging job guarded by `if: false` plus a comment that the owner enables it. A test parses both files and asserts each rule. The repository is private and unconfigured, so nothing runs until the owner dispatches it.
- [x] **Compile check:** `pnpm build` (electron-vite) succeeds and its result is quoted in the task commit; `out/` is ignored and not committed. `pnpm check` is green.
- [x] **Copy diagnostics:** Settings has "Copy diagnostics" (ADR 0006, architecture 9). `diagnostics:collect` returns text with: app version, Electron and Node versions, OS and architecture, RAM, free disk, module list with version and health, Claude readiness state, counts (generations, versions), and the last 20 error lines from main. It never includes file contents, generation titles, prompts, chat text, paths under the user's name (home is replaced by `~`), or tokens (tested with a fixture that contains each and a redaction check). Copied through main's clipboard.
- [x] **Legal-review file:** `docs/LEGAL-REVIEW.md` lists every open item below with the question, the evidence and the decision needed. It is a list for a lawyer or the owner, not advice.
- [x] **Release runbook:** `docs/RELEASING.md` describes what the owner does later (create the repository settings, certificates and secrets, enable the workflow, run a package on each OS, test on a clean machine, sign and notarize, publish), each step marked "owner, not done". It states that nothing in it has been run.

### Legal-review items (to be written into `docs/LEGAL-REVIEW.md`)

1. ADR 0015: ffmpeg (GPL-3.0-or-later build with libx264) downloaded by the user at setup and run as a subprocess; is the app "distributing" GPL code by offering the download, what source offer must the Setup page give, and is the third-party build host (`eugeneware/ffmpeg-static` b6.1.1; evermeet.cx build on macOS x64) acceptable?
2. ADR 0017: the speech runtime (python-build-standalone, `phonemizer` GPL-3.0, `espeakng-loader` GPL-3.0-or-later, wheels, Kokoro and Whisper weights) downloaded and run as a subprocess; same questions, plus whether our `speech.py` (our code, importing GPL packages only inside the separate process) is aggregation.
3. `sharp-libvips` (LGPL-3.0-or-later) is shipped inside the app through Hyperframes: relinking and replacement rights, source offer, notice text; is a dynamic library inside an asar-unpacked folder enough?
4. Chromium browser module (downloaded through Puppeteer's browser tooling): its licence set and notice requirements are **not yet checked**.
5. Voice and weight licences (Kokoro Apache-2.0 weights; per-voice licence in the catalog; Whisper small.en MIT) and the commercial-use flag shown to users.
6. YouTube pack (spec 017): MIT text adapted from a third-party repo, copyright line kept; style packs original.
7. Terms of use for driving the user's own Claude CLI and for web search through it (slice 0 gate; spec 011 open questions); no credentials stored.
8. Brand: product name "Motionwright", the logo and fonts in `docs/brand/` (font licences unchecked; spec 010 open question), and trademark search (not done).
9. The licence choice itself (decision 1) and who the copyright holder is named as.
10. Privacy statement wording for README and Settings (what leaves the computer: search text and the chat to Claude, downloads from third-party hosts).
11. Code signing identity names and the Apple and Windows developer accounts: owner matters, no legal review.

## Design

- **Config:** `electron-builder.yml` (YAML, no secrets), `build/` assets already present. Entitlements are not written; the v27 docs say defaults are minimal for stock Electron (not checked for v26, **unverified**).
- **Scripts folder:** `scripts/notices.mjs` + formatter (`scripts/notices-format.mjs`), tested under `scripts/*.test.mjs` (add to `vitest.config.ts` include). No TypeScript runner is added.
- **Main:** `src/main/diagnostics/` (`collect.ts` pure on a context object, `redact.ts`, `wire.ts`), `modules/wire.ts` uses `resolveBundledPath` from `src/main/modules/bundled-path.ts`.
- **IPC:** `diagnostics:collect` `{}` -> `{text}` in the contract; the renderer copies through a main-side clipboard call (`diagnostics:copy` could replace it; one channel, main writes to clipboard and returns `{copied: true}`).
- **UI:** a row on the Settings page (shared with spec 011 and 017); no new page.
- **Docs:** `README.md`, `CONTRIBUTING.md`, `LICENSE`, `NOTICE`, `docs/THIRD-PARTY.md`, `docs/LEGAL-REVIEW.md`, `docs/RELEASING.md`, ADR 0019, ADR 0017 amendment.

## Prior art

Checked 2026-12-09 from the npm registry and `api.github.com`; official docs fetched where noted.

| Candidate                                                                                                | Licence (SPDX) | Last release / push                            | Fit and choice                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **electron-builder** 26.18.0 (https://github.com/electron-userland/electron-builder)                     | MIT            | npm 2026-10-20; pushed 2026-12-08; 14.7k stars | Config-driven (YAML), NSIS and dmg, ships `scheme.json`. **Chosen for config** (decision 2); `electron-updater` 6.8.11 (MIT, same repo) is **not added**: no feed exists and no publishing.                       |
| Electron Forge 8.0.1 (https://github.com/electron/forge)                                                 | MIT            | npm 2026-09-29; pushed 2026-12-07              | The tool Electron's own docs recommend (fetched). It would replace electron-vite's packaging story and our existing `build/` assets are NSIS-style. Alternative if the owner wants the official path; not chosen. |
| `@electron/asar` 4.3.4                                                                                   | MIT            | npm 2026-11-24                                 | Only needed to inspect archives; not used (would create an archive).                                                                                                                                              |
| `ajv` 8.20.0                                                                                             | MIT            | npm 2026-04-24                                 | Validates `electron-builder.yml` against `scheme.json` without packaging. Already in the tree transitively (6.15.0 and 8.20.0); add 8.x as an explicit dev dependency. **Chosen.**                                |
| `generate-license-file` 4.2.5 (TobyAndToby)                                                              | ISC            | npm 2026-08-29; pushed 2026-12-08; 100 stars   | Writes one notice file; README mentions npm only, pnpm support **unverified**. Not chosen.                                                                                                                        |
| `license-checker-rseidelsohn` 5.0.1                                                                      | BSD-3-Clause   | npm 2026-05-27; pushed 2026-12-03; 204 stars   | Has `--production`, `--markdown`, `--failOn`; reads `node_modules`, pnpm layout **unverified**. Not chosen; its `--failOn` idea is copied into our deny-list test.                                                |
| **`pnpm licenses list --json`** (built in)                                                               | pnpm is MIT    | n/a                                            | Run here: 181 production packages with name, versions, paths, licence, homepage. **Chosen**; plus a small formatter of ours. No new dependency.                                                                   |
| GitHub Actions: `actions/checkout`, `actions/setup-node`, `pnpm/action-setup`, `actions/upload-artifact` | MIT each       | latest v7.0.1, v7.2.0, v6.1.1, v7.0.2          | Used with pinned versions in disabled workflow files.                                                                                                                                                             |
| electron-builder docs: GitHub Actions guide (`website/docs/github-actions.md` on `master`)               | MIT repo       | master                                         | Pattern for a matrix workflow; its sample triggers on push and tags and publishes, so it is **adapted** to manual dispatch with no publishing.                                                                    |

Result: **use electron-builder (config) and ajv (dev) and pnpm's own licence listing; adapt the electron-builder CI pattern; add no runtime dependency.** The official Electron recommendation is Forge; the owner may overrule (decision 2).

## Touches (for the orchestrator)

- Root files (hot, parent-owned): `package.json`, `pnpm-lock.yaml` (not hand-edited), `vitest.config.ts`, `.gitignore` (only if `release/` is missing), `README.md`, new `LICENSE`, `NOTICE`, `CONTRIBUTING.md`, `electron-builder.yml`.
- New: `scripts/`, `.github/workflows/check.yml`, `.github/workflows/package.yml`, `.github/ISSUE_TEMPLATE/bug.yml`, `docs/LEGAL-REVIEW.md`, `docs/RELEASING.md`, `docs/decisions/0019-app-licence.md`, ADR 0017 and 0005 amendments, `docs/THIRD-PARTY.md`, `docs/GLOSSARY.md` ("diagnostics" if not present).
- Main: `src/main/modules/wire.ts`, new `src/main/modules/bundled-path.ts`, new `src/main/diagnostics/`, `ipc/handlers/diagnostics.ts`, **`ipc/handlers/index.ts`**, `src/main/index.ts`.
- Shared: **`src/shared/ipc/contract.ts`** (1 channel).
- Renderer: Settings page row.
- Never touched: `src/main/window.ts` security flags, `src/astryx-themes.ts`, `src/themes/*/motionwright.*`, `pnpm-lock.yaml` by hand, `out/`, `release/`.
- Conflicts: Settings page (011, 017); `package.json` and lockfile with 016 (`yazl`); do dependency changes in one wave-prep commit.

## Out of scope (owner decides later)

Creating any bundle, installer, dmg, zip, archive or `.exe`; code signing and notarization (certificates, Apple and Windows accounts, secrets); auto-update (`electron-updater`, update feed); GitHub repository settings, releases, tags and changelog automation; first-run test on clean machines; running a package on Windows or Apple Silicon; Linux; app store builds; a website; telemetry; version bump; trademark search.

## Tasks

Each task is tests first, then code, one Conventional Commit, `pnpm check` green. No task runs a packager.

- [x] Decision doc: ADR 0019 app licence (Apache-2.0 recommended, owner approval recorded) and amend ADR 0005 point 7 and ADR 0017 (`speech.py` licence wording)
- [x] `LICENSE`, `NOTICE` stub and `package.json` metadata (`license`, `author`, `homepage`, `repository`), with the SPDX-match test
- [x] Notice formatter (`scripts/notices-format.mjs`) with deny-list and allowlist tests on fixtures
- [x] Notice generator from `pnpm licenses` and module manifests; generate `docs/THIRD-PARTY.md` and `NOTICE`; investigate per-platform listing (`supportedArchitectures`) and record the result
- [x] `resolveBundledPath` for the Hyperframes script path + tests; use it in `modules/wire.ts`
- [x] Add `ajv` dev dependency (wave-prep) and `electron-builder.yml` with a schema-validation test against `app-builder-lib/scheme.json` (no packager run)
- [x] `asarUnpack` coverage test: list native files in the installed tree and assert each is matched
- [x] No-artifacts guard test (forbidden commands in scripts, workflows, config) and no-secrets test
- [x] Disabled CI workflow files (`check.yml`, `package.yml`) with a parser test of every rule
- [x] Diagnostics: `collect`, `redact` and contract channel + tests with a private-content fixture
- [x] Settings "Copy diagnostics" row and wiring
- [x] `README.md`, `CONTRIBUTING.md`, bug issue template (no installer claims)
- [x] `docs/LEGAL-REVIEW.md` and `docs/RELEASING.md` (owner steps, all marked not done)
- [x] Compile check: run `pnpm build` and `pnpm check`, quote output in the commit; confirm `git status` shows no `release/` or `out/` content staged
- [x] Mark spec done and update `docs/DECISIONS-FOR-REVIEW.md` with the outcome (done by the orchestrator at the end)

## Decisions taken (for owner review)

1. **App licence: Apache-2.0** (reasoning above); MIT is the accepted alternative. The licence file is written only after the owner approves.
2. **Packaging tool: electron-builder (config only), not Electron Forge,** although Electron's docs recommend Forge: the project builds with electron-vite (whose guide uses electron-builder), `build/` already holds NSIS-style assets, and the config can be schema-checked without packaging. Forge is the alternative if the owner wants the official tool.
3. **Pinned to 26.18.0 (npm `latest`) and not v27 alpha;** 26.18.1 exists under the `v26` tag. Config keys follow the v26 schema; v27 renames the macOS signing keys, so the upgrade is its own task.
4. **`publish: null` and no `electron-updater`.** v26 can publish implicitly in CI; the file and the workflow state "never" explicitly.
5. **CI workflows are `workflow_dispatch` only,** read-only permissions, packaging job guarded by `if: false`.
6. **Unsigned config:** `identity: null`, hardened runtime off until signing exists; entitlements not written.
7. **Notices generated from `pnpm licenses` plus module manifests,** with a deny-list test; no extra tool.
8. **`ajv` is added as a dev dependency** for the schema check; it is already present transitively.
9. **`"private": true` stays,** so an accidental `npm publish` fails.
10. **Diagnostics text is redacted by code** (home path, titles, chat) and tested, never by prompt.
11. **Roadmap items "signed installable app", "first-run on clean machines", "release automation" are deferred** by the owner directive, not dropped.

## Open questions

1. **Apache-2.0 or MIT** (decision 1)? Default: Apache-2.0.
2. **Copyright holder line** for `LICENSE` and `NOTICE`: the owner's name or an organisation? Default: leave a clearly marked blank until the owner answers; do not guess.
3. **Brand and font licences** in `docs/brand/`: owner to confirm (unchecked).
4. **Does `asarUnpack` work for `ELECTRON_RUN_AS_NODE` children?** Unverifiable without packaging; owner runs the first package (see `docs/RELEASING.md`).

## Outcome (done, preparation only; deviations from the text above)

- **Docs:** `docs/RELEASE-CHECKLIST.md` replaces the two planned files `docs/LEGAL-REVIEW.md` and `docs/RELEASING.md` (legal items in section 2, owner steps in section 5, all "not done"), by the owner-side instruction for this run. It also lists the unverified facts and the repository settings to configure.
- **Platform listing:** `supportedArchitectures` was not used. The notice generator takes the production closure from `pnpm-lock.yaml` filtered to darwin-arm64, darwin-x64 and win32-x64, reads licences from `pnpm licenses` for what is installed, and from the npm registry for the 8 packages other machines install (`scripts/platform-licences.json`). Whether `pnpm licenses` honours `supportedArchitectures` was not tested.
- **LGPL:** it appears for the two `sharp-libvips` packages and inside the licence expression of `@img/sharp-win32-x64` and `@img/sharp-wasm32` (not "once"); a test limits it to `@img/sharp-*`.
- **Guard test:** it scans `package.json` scripts, non-test `scripts/*.mjs` and every workflow job except one that is disabled with `if: false` and says `--publish never` (the spec's "no workflow mentions electron-builder" cannot hold with a disabled packaging job).
- **Diagnostics:** one channel, `diagnostics:copy` (builds, copies and returns the text), in `contract-diagnostics.ts`. The Settings card was not driven in the running app.
- **Lockfile:** only electron-builder 26.18.0 and ajv 8.20.0 (dev) and their trees were added; `pnpm-workspace.yaml` marks `electron-winstaller` build scripts as not allowed.
- **Not done by design:** any package, signature, release, tag, publication or secret.
