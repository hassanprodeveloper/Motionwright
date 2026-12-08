---
id: 004
title: Build and watch
status: done # draft | approved | in-progress | done
---

## Goal

The user approves the plan, the agent writes the composition, the app renders a fast DRAFT the user watches in the chat, and once the user approves the draft the app renders the FINAL full HD video, saved as version v1.

## Owner decisions (approved 2026-12-09)

1. **Playback** uses a read-only custom protocol `app-media://` registered in main. It serves only files under `<generations>/<id>/versions/`, with path-traversal and symlink protection. `contextIsolation`, `sandbox` and `nodeIntegration` in `src/main/window.ts` are not touched. The renderer CSP gains `media-src app-media:` only. ADR 0016.
2. **Two stages.** First a DRAFT (quality `draft`, 15 fps; Hyperframes cannot render below the composition canvas, so the draft is low quality and low frame rate, not smaller). The user approves or requests changes in the chat. Only after approval the app renders the FINAL (default `looks` quality, 30 fps). The final is rendered by the app, with no agent turn. Versions follow ADR 0010: the first successful draft creates `v1` with stage `draft`; re-rendering a draft after changes replaces that draft in place; approving it and rendering the final makes `v1` stage `final`. Editing a finished version creates v2 (slice 5).
3. **Failed renders** are fed back to the agent inside the same turn (the `render` tool returns the error text). At most 2 automatic fix-and-retry attempts (3 renders in all); the chat shows "Fixing and retrying (1 of 2)". After that a normal error block with Retry appears.
4. **Other:** generic-looking output is accepted until slice 7. Temporary canvas sizes per destination (replaced by presets in slice 13): youtube-video and ad 1920x1080; youtube-short and instagram-reel 1080x1920; maximum 60 seconds (a prompt rule). Progress is parsed from the real Hyperframes 0.10.25 output (see Design); stage text is the fallback.

## Verified facts about Hyperframes 0.10.25 (run for real, 2026-12-09)

- Command: `ELECTRON_RUN_AS_NODE=1 <electron> node_modules/hyperframes/bin/hyperframes.mjs render <dir> -o <file> --quality draft|looks --fps N`. The project dir needs only `index.html`.
- Environment: `HYPERFRAMES_BROWSER_PATH`, `HYPERFRAMES_FFMPEG_PATH` and `HYPERFRAMES_FFPROBE_PATH` point to our downloaded tools. **ffprobe is required** (the render fails with "FFprobe not found", and assembling fails without a working one). Setup therefore adds an `ffprobe` module from the same pinned ffmpeg-static `b6.1.1` release and licence (ADR 0015 note).
- stdout carries machine lines `@hf-progress {"code":"capture","done":68,"total":150,"pct":45}` (codes: compile, extract_video, process_audio, start_browsers, capture, encode, assemble) between decorative bar lines. `pct` runs 0 to 99. Exit 0 and the file exists on success; exit 1 on failure with a human message on stderr (for example `sub_timeline_script_failure: ... ReferenceError`). A draft of 10 s took about 6 s.
- Cancel: the process runs in its own process group and the group is killed (Windows: `taskkill /T /F`).

## User stories

- As a creator, I want to approve a plan and see a draft appear in the chat, so that I never leave the conversation.
- As a creator, I want to approve the draft before the slow final render, so that I do not wait for a video I do not want.
- As a creator, I want render progress and a Cancel button, so that a slow machine does not feel stuck.
- As a creator, I want a clear error with Retry only when the app could not fix a failure itself.

## Acceptance criteria

- [x] Approving a plan records the decision and starts a build turn: the agent is told to write the composition and render a draft.
- [x] Agent app tools with Zod inputs: `write_files` (paths relative to `composition/`; absolute paths, `..` and symlink escapes rejected; size and extension caps; tested) and `render` (renders the DRAFT and waits for it). The agent still has no shell, file or web tools (spawn-arguments test and tool list asserted).
- [x] `write_files` and `render` work only after a plan is approved and only for kind `video`; otherwise a tool error (tested).
- [x] Rendering goes through the `Renderer` capability (ADR 0003): `render({compositionDir, outFile, stage, footage, signal}) -> AsyncIterable<RenderEvent>` (the adapter maps stage to quality and fps); one contract suite runs against `FakeRenderer` and `HyperframesRenderer`.
- [x] A `progress` block updates live (fraction, stage text) with Cancel. Cancel kills the process group and ends the block as cancelled (tested).
- [x] A successful draft shows a `result` block with a player and Approve / Request changes. Request changes sends the note to the agent as a new turn. Approve renders the final (progress block, then a final `result` block). Playback needs no new Electron privilege (ADR 0016).
- [x] Version `v1` is saved under `versions/v1/` with `draft.mp4`, `output.mp4` (after the final), `composition/`, `settings.json`, `brief.md` and a Zod-validated `version.json`. A failed render never creates a version (tested).
- [x] A failed draft render is returned to the agent in the same turn; after 2 fix attempts an error block with Retry shows. A failed final shows an error block with Retry that re-runs the final without an agent turn (tested). Retry always re-renders the current composition; changing it is a message to the agent.
- [x] One render at a time; the next waits and shows "Queued" (tested).
- [x] Closing the app mid-render kills the process group; reopening shows the progress block as interrupted with Retry (tested). Intermediate files are removed after success and kept on failure.
- [x] Covered by tests with `FakeAgent` and `FakeRenderer`; the real adapter has an argument test, a parser test on recorded output, and a manual run in the real app (done 2026-12-09: plan, draft with live progress, playback and seek over `app-media://`, traversal probes refused, approve, final, reopen; cancel and process cleanup checked with `hyperframes.real.test.ts`).

## Design

- **Capability `Renderer`** in `src/main/render/port.ts`; adapters `FakeRenderer` and `HyperframesRenderer` (`hyperframes.ts`, `progress.ts`, `kill-tree.ts`). `RenderEvent` = `{type:'progress', fraction, stage?}` | `{type:'done', outFile}` | `{type:'error', error}`.
- **Queue** `src/main/render/queue.ts`: one job at a time, `queued | running | done | failed | cancelled`, cancel, `cancelAll` on quit.
- **Versions** `src/shared/version.ts` + `src/main/versions/store.ts`: render goes to `<generation>/.render/<job>/`, then the store moves it into `versions/v1/`.
- **Build** `src/main/chat/build.ts` owns render runs, progress/result blocks, fix-retry accounting, final render and interrupted handling; `agent/build-tools.ts` implements `write_files` and `render`.
- **Blocks** (`src/shared/blocks.ts`): `progress` `{id, stage:'draft'|'final', state, fraction?, label?}` and `result` `{id, stage, versionId, file, width, height, decision?}`. New user message `result-decision`.
- **IPC:** `render:cancel` and `render:retry` (both `{id}` = generation id). Video bytes flow through `app-media://<generationId>/<relative path>`, not IPC.
- **UI:** `ProgressBlock`, `ResultBlock` (Astryx; read `docs/UI-ASTRYX.md`), error block reused. Wireframe `#generation`.
- **Dependencies:** none new. New module manifest `ffprobe`.

## Out of scope

Editing, v2 and rollback (5), gallery (6), style packs and lint pass (7), voice, captions, music (8), image/slider/PDF (9), presets and safe areas (13), "Show in folder".

## Tasks

- [x] Docs: spec decisions, ADR 0016 (media protocol), ADR 0015 ffprobe note
- [x] `ffprobe` module manifest (Hyperframes needs it)
- [x] Schemas: `RenderEvent`, `Version`, `progress` and `result` blocks, `result-decision`, tool inputs, canvas table + tests
- [x] `Renderer` port, `FakeRenderer`, contract suite
- [x] Render queue + tests
- [x] Version store + tests
- [x] `write_files` tool with folder jail + tests
- [x] `render` tool: gates, fix-retry cap + tests
- [x] Build orchestration in chat service: draft, decision, final, interrupted + tests
- [x] `HyperframesRenderer`: argv, progress parser on recorded output, kill tree + tests
- [x] `app-media://` protocol (path jail + tests), IPC `render:cancel` and `render:retry`, wiring
- [x] `ProgressBlock` and `ResultBlock`
- [x] System prompt build rules, context lists versions, spawn-argument test
- [x] Manual run in the real app with the real CLI; mark spec done

## Open questions

None. Notes from the real run: the draft is not smaller than the final (Hyperframes cannot render below the canvas), and compositions load GSAP from a CDN, so rendering needs internet until a local copy is shipped.
