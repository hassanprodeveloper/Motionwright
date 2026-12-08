---
id: 002
title: Tool setup
status: in-progress # draft | approved | in-progress | done
---

## Goal

Onboarding detects the machine, then installs the tools the app needs (ffmpeg, a browser engine, Hyperframes) with per-item progress, sizes, resume after interruption and a repair button.

## User stories

- As a creator, I want the app to set up its own tools, so that I never touch a terminal or Homebrew.
- As a creator on a slow connection, I want downloads to resume, so that an interruption does not restart them.
- As a creator, I want to see sizes first and skip optional items, so that nothing heavy happens by surprise.

## Acceptance criteria

- [x] Setup page lists every module with name, purpose, size, required or optional, and a state: `missing`, `downloading`, `installing`, `ready`, `broken`.
- [x] Machine info (OS, CPU arch, RAM, free disk, GPU name) is shown. Not enough free disk for a required module shows the reason and blocks only that module.
- [ ] Required modules install in order; optional ones can be skipped and installed later.
- [x] Downloads show bytes done / total, resume from a partial file after an interruption (HTTP Range), and verify a pinned SHA-256 before install. A bad hash deletes the file and reports an error.
- [x] Every launch runs each module's health check (runs the tool, checks its version output); a failure marks it `broken` and offers Repair (reinstall).
- [x] Per-OS artifacts: macOS arm64, macOS x64, Windows x64. A module with no artifact for this machine shows "not available on this machine".
- [x] Tools live in `<userData>/tools/<id>/<version>/`; state in `<userData>/tools/state.json` (Zod). No Homebrew or system tools are used.
- [x] Module progress is pushed as an event; "Re-check all" re-runs every health check.
- [x] Tests use a local HTTP server and fake archives; no real downloads in tests.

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

- [x] `ModuleManifest`, `ModuleView`, `MachineInfo` schemas + tests
- [x] Machine detection + tests with injected OS values
- [x] Registry: load manifests, pick per-OS artifact, "not available" case
- [x] Resumable downloader with SHA-256 verify + tests against a local HTTP server
- [x] Installer (extract, place, state file) + tests with fake archives
- [x] Health checks and repair + tests with fake tools
- [x] Module service (queue, events, cancel) and IPC channels
- [ ] ffmpeg manifest (blocked on the licence decision). Browser (3 platforms) and Hyperframes (bundled) manifests are done
- [x] Setup page UI with progress, skip, repair, Re-check all
- [x] Verified in `pnpm dev` on this Mac (Intel): browser downloaded, hash-checked, extracted and Ready; Hyperframes Ready. Spec stays in-progress until ffmpeg

## Decisions (owner, 2026-12-09)

1. **Hyperframes is bundled**, not downloaded: a pinned dependency inside the app, run with the app's own Electron-as-Node (`ELECTRON_RUN_AS_NODE`). Its manifest has `delivery.kind = "bundled"` and still records version, license and health check.
2. **ffmpeg manifest is deferred** until the licence route is chosen (ADR 0005 excludes GPL builds; most static builds are GPL, and an LGPL build has no libx264, so the H.264 encoder choice must be checked against what Hyperframes needs). Everything else in this slice is built first; the ffmpeg module is the last task and is blocked on that decision.
