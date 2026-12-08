---
id: 002
title: Tool setup
status: draft # draft | approved | in-progress | done
---

## Goal

Onboarding detects the machine, then installs the tools the app needs (ffmpeg, a browser engine, Hyperframes) with per-item progress, sizes, resume after interruption and a repair button.

## User stories

- As a creator, I want the app to set up its own tools, so that I never touch a terminal or Homebrew.
- As a creator on a slow connection, I want downloads to resume, so that an interruption does not restart them.
- As a creator, I want to see sizes first and skip optional items, so that nothing heavy happens by surprise.

## Acceptance criteria

- [ ] Setup page lists every module with name, purpose, size, required or optional, and a state: `missing`, `downloading`, `installing`, `ready`, `broken`.
- [ ] Machine info (OS, CPU arch, RAM, free disk, GPU name) is shown. Not enough free disk for a required module shows the reason and blocks only that module.
- [ ] Required modules install in order; optional ones can be skipped and installed later.
- [ ] Downloads show bytes done / total, resume from a partial file after an interruption (HTTP Range), and verify a pinned SHA-256 before install. A bad hash deletes the file and reports an error.
- [ ] Every launch runs each module's health check (runs the tool, checks its version output); a failure marks it `broken` and offers Repair (reinstall).
- [ ] Per-OS artifacts: macOS arm64, macOS x64, Windows x64. A module with no artifact for this machine shows "not available on this machine".
- [ ] Tools live in `<userData>/tools/<id>/<version>/`; state in `<userData>/tools/state.json` (Zod). No Homebrew or system tools are used.
- [ ] Module progress is pushed as an event; "Re-check all" re-runs every health check.
- [ ] Tests use a local HTTP server and fake archives; no real downloads in tests.

## Design

- **UI:** Setup page (Astryx `Card`, `Badge`, `Button`, progress component per `astryx component`), reachable from the shell nav and from the readiness flow. Structure follows the wireframe `#setup`.
- **Logic (main):** `modules/registry.ts` (loads manifests, picks per-OS artifact), `modules/download.ts` (resumable, hashing), `modules/install.ts` (extract, place, mark ready), `modules/health.ts`, `machine/detect.ts`, `modules/service.ts` (queue, events, repair). Manifests are data in `src/main/modules/manifests/*.json`, validated by `ModuleManifest`.
- **IPC** (`src/shared/ipc/contract.ts`): `modules:list` (void -> `ModuleView[]`), `modules:install` (`{id}`), `modules:cancel` (`{id}`), `modules:repair` (`{id}`), `modules:recheckAll` (void), `machine:info` (void -> `MachineInfo`); event `modules:changed` (`ModuleView`).
- **Data / schemas** in `src/shared/modules.ts`:
  - `ModuleManifest`: `id`, `name`, `capability`, `version` (exact, never "latest"), `license` (SPDX), `source` (URL of upstream), `required`, `sizeBytes`, `artifacts` (map `darwin-arm64 | darwin-x64 | win32-x64` to `{url, sha256, sizeBytes, archive: 'zip' | 'tar.xz' | 'none', binPath}`), `health` (`{args, expect}` regex on stdout), `fallback?`.
  - `ModuleView` = manifest summary + `state` + progress. `MachineInfo` = `{os, arch, ramBytes, freeDiskBytes, gpu?}`.
- **Modules in this slice:**
  - ffmpeg (required). Static build per OS.
  - Browser engine (required): Chrome for Testing `chrome-headless-shell`, pinned version, per-OS zip from Google's CfT storage, SHA-256 computed by us when pinning.
  - Hyperframes (required): pinned `0.10.25` (Apache-2.0; the prototypes used 0.10.21, so we pin deliberately). See open question 1.
- **New dependencies:** none expected (Node `fetch`, `crypto`, `zlib`). Zip extraction needs one well-known library (`yauzl` or `extract-zip`); `tar.xz` extraction needs `tar` plus xz support. Reason stated here, to be confirmed in the task.

## Out of scope

- Voice, transcriber, music modules (slice 8), Python environment (added with the first module that needs it), any module that calls the model, user-installed modules.

## Tasks

- [ ] `ModuleManifest`, `ModuleView`, `MachineInfo` schemas + tests
- [ ] Machine detection + tests with injected OS values
- [ ] Registry: load manifests, pick per-OS artifact, "not available" case
- [ ] Resumable downloader with SHA-256 verify + tests against a local HTTP server
- [ ] Installer (extract, place, state file) + tests with fake archives
- [ ] Health checks and repair + tests with fake tools
- [ ] Module service (queue, events, cancel) and IPC channels
- [ ] ffmpeg, browser, Hyperframes manifests with real pinned hashes
- [ ] Setup page UI with progress, skip, repair, Re-check all
- [ ] Verify in `pnpm dev` on this Mac; mark spec done

## Open questions (need a decision before approval)

1. **How Hyperframes is delivered.** It is an npm package needing Node >= 22.19 and ~18 dependencies. Installing it by download would need npm on the user's machine. Recommendation: ship it as a pinned dependency inside the app and run it with the app's own Electron-as-Node (`ELECTRON_RUN_AS_NODE`), so there is no download and no user Node. Its manifest still records version, license and health check, and the Renderer adapter (slice 4) is unchanged. This differs from the roadmap's "downloads Hyperframes".
2. **ffmpeg licence.** ADR 0005 excludes GPL code from bundling. Most static ffmpeg builds (including `ffmpeg-static`) are GPL builds. We need an LGPL-only build per OS (for example BtbN `win64-lgpl` on Windows; a macOS LGPL source still has to be chosen and verified). Until chosen, the ffmpeg manifest cannot be written.
