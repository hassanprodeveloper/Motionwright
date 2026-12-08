---
id: 001
title: Claude readiness
status: in-progress # draft | approved | in-progress | done
---

## Goal

On every launch the app finds the user's Claude CLI and shows whether it is ready, with a clear next step for each problem.

## User stories

- As a creator, I want to see at a glance whether Claude is ready, so that I know why generating would fail.
- As a creator, I want a fix step and a Re-check button for each problem, so that I can recover without a terminal.

## Acceptance criteria

- [ ] Four states are shown: `ready`, `not-installed`, `broken` (was found before, now missing or failing), `not-signed-in`.
- [ ] Check runs at launch and on Re-check. It finds `claude` on PATH and in known install folders (macOS GUI apps do not inherit the shell PATH), runs `claude --version`, then `claude auth status`.
- [ ] `broken` is reported when a previously saved CLI path is gone or fails to run; the saved path is updated when a working CLI is found.
- [ ] Version is parsed with `^(\d+\.\d+\.\d+)`; the child environment drops `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN` (Kine pattern).
- [ ] Only the `loggedIn` flag from `auth status` is read; email, org and plan are discarded and never stored or logged (ADR 0004).
- [ ] Not-signed-in step opens the CLI sign-in (`claude auth login`) and re-checks when it exits.
- [ ] App shell with navigation (Home, Gallery placeholder, Settings placeholder) and a status indicator in the header showing the state.
- [ ] First-run screen shows the status card; when `ready`, the user continues into the shell.
- [ ] App data folder and `settings.json` are created and validated with Zod; a corrupt file is backed up and replaced by defaults.
- [ ] Status changes are pushed to the renderer as an event.
- [ ] Tests use a fake `claude` script for all four states, plus a timeout case.

## Design

- **UI:** `StatusIndicator` in the shell header; `ReadinessScreen` with a card per state (title, one-line explanation, fix steps, Re-check, and Sign in for `not-signed-in`). Astryx components; read `docs/UI-ASTRYX.md` and use `astryx component <Name>` first.
- **Logic (main):** `claude/locate.ts` (candidate paths per OS), `claude/probe.ts` (spawn with timeout, no shell), `claude/status.ts` (combine into a state), `claude/login.ts`. Spawn uses an args array; never reads `~/.claude`.
- **IPC** (add to `src/shared/ipc/contract.ts`): `claude:status` (void -> `ClaudeStatus`), `claude:recheck` (void -> `ClaudeStatus`), `claude:login` (void -> `ClaudeStatus`); event `claude:statusChanged` (main -> renderer, via the preload's single event bridge, kept tiny); `settings:get` (void -> `Settings`).
- **Data:** schemas in `src/shared/claude.ts` and `src/shared/settings.ts`:
  - `ClaudeStatus` = discriminated union on `state`: `ready {version, path}`, `not-installed`, `broken {reason, lastPath}`, `not-signed-in {version, path}`; all carry `checkedAt`.
  - `Settings` = `{ schemaVersion: 1, claude: { lastKnownPath?: string }, research: { enabled: true } }`.
  - Stored at `<userData>/settings.json`; data folder `<userData>/data/`.
- **New dependencies:** none (Node `child_process`, a router-free state switch for navigation).

## Out of scope

- Installing Claude for the user, tool downloads (slice 2), anything that calls the model, API-key mode (see ADR 0004 gate).

## Tasks

- [ ] `ClaudeStatus` and `Settings` schemas + tests
- [ ] Settings store (create, validate, back up corrupt) + tests
- [ ] CLI locate + probe + status logic with fake-CLI tests (4 states, timeout)
- [ ] IPC channels `claude:*`, `settings:get`, handlers, status event
- [ ] App shell and navigation with placeholders
- [ ] Readiness screen, status indicator, Re-check and Sign in
- [ ] Verify in `pnpm dev`; mark spec done

## Open questions

- Windows install locations for `claude` (npm global, native installer) need confirming on a Windows machine; the locate list is data so it is easy to extend.
