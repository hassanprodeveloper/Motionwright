# Release checklist (owner)

Status: **partly done.** Version 0.1.0 was packaged by `package.yml` on GitHub's runners and published as a GitHub release: unsigned (macOS builds are ad-hoc signed, not notarised). Code signing, notarisation and the legal review below are still open. The repository is public. Every step below is for the owner and is marked "owner, not done" unless it says it was done or checked.

## 1. What is ready in the repository

| Item                        | Where                                                            | State                                                                                                                                |
| --------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| App licence Apache-2.0      | `LICENSE`, `package.json`, ADR 0019                              | Written by delegated decision. **Owner to confirm** (MIT is the accepted alternative).                                               |
| Notices                     | `NOTICE`, `docs/THIRD-PARTY.md`, `scripts/notices.mjs`           | Generated from the lockfile for darwin-arm64, darwin-x64, win32-x64 (286 production packages). A test keeps them in step.            |
| Packaging config            | `electron-builder.yml`                                           | Checked against electron-builder 26.18.0's `scheme.json` with ajv. Used by `package.yml` to build v0.1.0.                            |
| asar plan                   | `asarUnpack` in the config, `scripts/asar-unpack.test.mjs`       | In the v0.1.0 mac-x64 build, Hyperframes, sharp and libvips sit outside asar and the app launches. arm64 and Windows **unverified**. |
| Bundled-path helper         | `src/main/modules/bundled-path.ts`                               | Points child processes at `app.asar.unpacked` when packaged. Unit-tested; not run in a package.                                      |
| Manual CI                   | `.github/workflows/check.yml`, `package.yml`                     | Manual dispatch only, read-only default token, no secrets, pinned actions. `package.yml` built and released v0.1.0.                  |
| Guard test                  | `scripts/no-artifacts.test.mjs`                                  | Fails if scripts or `check.yml` run packaging, signing or publishing; only `package.yml` may package and release.                    |
| Copy diagnostics            | Settings, `diagnostics:copy`                                     | Redaction unit-tested. **Not driven in the running app** (only `pnpm build` was run).                                                |
| README, CONTRIBUTING, issue | `README.md`, `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/bug.yml` | Describe the v0.1.0 download and the first-run steps for unsigned builds.                                                            |

## 2. Legal review (a lawyer or the owner decides; this is a list, not advice)

1. **ffmpeg and ffprobe (GPL-3.0-or-later builds)**, ADR 0015. Downloaded by the user at Setup from a third-party build host (`eugeneware/ffmpeg-static` b6.1.1) and run as a subprocess. Questions: does offering the download count as distributing GPL code, what source offer must Setup show, is that host acceptable. ADR 0015 says the macOS x64 build inside that release comes from evermeet.cx's "tessus" build, so there is a second origin to review.
2. **Speech runtime**, ADR 0017: python-build-standalone, `phonemizer` (GPL-3.0), `espeakng-loader` (GPL-3.0-or-later), wheels, Kokoro and Whisper weights, all downloaded. Same questions, plus whether our `speech.py`, which imports the GPL packages only inside the separate process, is mere aggregation. Per-wheel licences are not in the manifest (**unverified**).
3. **`sharp-libvips` (LGPL-3.0-or-later) ships inside the app** through Hyperframes. Verified from the packages themselves: on macOS libvips is `lib/libvips-cpp.8.18.8.dylib` in `@img/sharp-libvips-darwin-*`; on Windows `@img/sharp-win32-x64` carries `libvips-42.dll` and `libvips-cpp-8.18.8.dll` next to the sharp addon, and its licence field is "Apache-2.0 AND LGPL-3.0-or-later". All are unmodified separate dynamic libraries, which `asarUnpack` leaves replaceable (intent, **unverified in a real package**). Questions: source offer location, replacement and relinking notice, whether an unpacked folder is enough.
4. **Electron and Chromium.** The Electron runtime a packager ships carries Chromium's licence file; this checkout has no downloaded Electron binary, so its contents are **unverified**. Confirm the packaged app includes `LICENSE` and `LICENSES.chromium.html`.
5. **Browser module (Chrome for Testing headless shell 158.0.8127.107).** Recorded as BSD-3-Clause in the manifest; a Chromium build carries many more licences. **Not checked.**
6. **Voices and weights.** Kokoro weights Apache-2.0, per-voice licences in the catalog, Whisper small.en MIT; the "commercial use" flag shown to users needs a wording check.
7. **YouTube pack (spec 017).** Text adapted from `Jakeschincariol/youtube-agent-skill` (MIT, copyright line kept in `NOTICE` and `resources/platforms/youtube/LICENSE-youtube-agent-skill`). Style packs are original text; their upstream licences were never verified.
8. **Terms of use for driving the user's own Claude CLI** and for web search through it (ADR 0004, spec 011). The ADR's own finding is "not clearly allowed, not clearly forbidden" and "needs legal check". **Open.**
9. **Brand.** The name "Motionwright" (no trademark search done), the logo, and the fonts in `docs/brand/` and the theme (font licences unchecked). The licence of `docs/brand/` is the owner's choice.
10. **The licence choice and the copyright holder line.** `LICENSE` and `NOTICE` say "Motionwright contributors"; replace with a name or organisation if wanted.
11. **Privacy wording** in README and Settings: what leaves the computer (chat to Claude, search text, downloads from GitHub, Hugging Face and Google's Chrome for Testing host).
12. **Twelve installed packages publish no licence file** (only a `package.json` field); NOTICE says so for each. Decide if that is acceptable.
13. **Compositions load GSAP from a CDN** (see `docs/DECISIONS-FOR-REVIEW.md`): its licence terms and the offline limitation are not reviewed.

## 3. Unverified technical facts

- Whether Hyperframes runs as an `ELECTRON_RUN_AS_NODE` child from `app.asar.unpacked` in a real package, and whether electron-builder 26 with pnpm collects the dependency tree as the config expects. Nobody has packaged the app.
- Whether `files`, `asarUnpack` globs and `npmRebuild: false` behave as the schema suggests; the config was only validated for shape.
- electron-builder 26 documentation was not read (the site did not render); keys were checked only against `scheme.json`. v27 renames the macOS signing keys.
- **Platform limits from slice 13** (title and duration limits for Reel, Ad and others) marked "app default, not confirmed by the platform" in the presets.
- **Windows is untested.** Nothing was run on Windows x64. **Windows on ARM is not supported or tested.** Apple Silicon was not run either (development was on an Intel Mac); wheels and binaries exist for it per the manifests.
- The per-user data folder path on Windows (`%APPDATA%\Motionwright` expected) was not checked.
- The Copy diagnostics card and the Settings page were not exercised in the running app in this slice.
- `pnpm` 11.11.0 stalls silently when a freshly published transitive release (form-data 4.0.7, published inside the one-day `minimumReleaseAge`) enters the lockfile. The new lockfile entries were produced with pnpm 10 using `minimumReleaseAge=1440`, which picked form-data 4.0.6; installs with pnpm 11 then pass. Watch for this when updating dependencies.

## 4. Going public

Ready in the repository (checked 2026-12-11):

- `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` (private reporting link), `.github/CODEOWNERS`, issue and PR templates, `dependabot.yml`.
- Usage documentation: `docs/USER-GUIDE.md` for people, `docs/LLM-GUIDE.md` and `llms.txt` for AI assistants; `AGENTS.md` points coding agents at `CLAUDE.md`.
- Credits and licence copies for every adapted project, including the agent skills in `.claude/skills/` (`NOTICE`, `docs/THIRD-PARTY.md`).
- Secret scan of the whole git history: only made-up test values (`sk-ant-api03-ABCDEFGHIJ…`, `AKIAABCDEFGHIJKLMNOP`, a `BEGIN RSA PRIVATE KEY` header in a redaction test); no `.env` files.

Owner, not done:

- The repository is public. Commit author names and emails in the history are public with it.
- Default branch protection on `main`: require a pull request and the `check` workflow, no force pushes.
- Actions: keep the default workflow token read-only, keep `package.yml` manual-only.
- Turn on secret scanning, push protection, Dependabot alerts and private vulnerability reporting (the `SECURITY.md` link needs the last one).
- Add repository description, topics and the licence (GitHub detects `LICENSE`); decide on Discussions.
- Confirm the `repository` and `homepage` fields in `package.json` (they point at `hassanprodeveloper/Motionwright`). Keep `"private": true` so `npm publish` cannot succeed.
- Decide the licence of `docs/brand/` and its fonts (README says it is still open), and the voice pack's sample provenance (manifest says "Unconfirmed: sample provenance pending owner").

## 5. Packaging, signing and publishing (owner, partly done)

1. Confirm the reverse-DNS `appId` in `electron-builder.yml` (currently `com.motionwright.app`, a placeholder) and the copyright line.
2. Settle section 2 items that block shipping: 1, 2, 3, 4, 8.
3. **macOS signing (written, needs the owner's Apple account; this is what removes the "Move to Bin" warning).** Join the Apple Developer Program, create a "Developer ID Application" certificate, export it as `.p12`, and create an App Store Connect API key (`.p8`). Add repository secrets: `MAC_CSC_LINK` (base64 of the `.p12`), `MAC_CSC_KEY_PASSWORD`, `APPLE_API_KEY_P8` (contents of the `.p8`), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`. With `MAC_CSC_LINK` set, `package.yml` signs, enables the hardened runtime with `build/entitlements.mac.plist`, notarises, and checks the result with `codesign`, `spctl` and `stapler`. Not yet run: it has never had a certificate. A Windows code-signing certificate is still open.
4. Partly done: the v0.1.0 mac-x64 build was downloaded and launched. Still run the arm64 and Windows builds on real machines and inspect the result: unpacked Hyperframes and libvips, `LICENSE` and `NOTICE` present, Chromium licence file present, icons and installer images.
5. Test on a clean machine for each platform: first launch, Claude detection, tool downloads, a build and a render.
6. Done: CI packages through `package.yml` (manual dispatch), electron-builder keeps `--publish never`, and only the opt-in release job publishes.
7. Done for v0.1.0 (tag, GitHub release, generated notes). No changelog automation exists.
8. Auto-update (an update feed and `electron-updater`) is deliberately not set up.
9. Bump the version before the next release (`0.1.0` is released).

## 6. Dependency notices when anything changes

```bash
node scripts/notices.mjs                      # rewrite THIRD-PARTY tables and NOTICE
node scripts/notices.mjs --refresh-platforms  # re-read the npm registry for other-machine packages
```

The test `scripts/notices-tree.test.mjs` fails until these are re-run after a lockfile change.
