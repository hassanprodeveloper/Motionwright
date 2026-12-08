---
id: 004
title: Build and watch
status: draft # draft | approved | in-progress | done
---

## Goal

The user approves the plan, the agent writes the composition, the app renders it, and the progress and the finished video appear in the chat as version v1.

## User stories

- As a creator, I want to approve a plan and see the video appear in the chat, so that I never leave the conversation.
- As a creator, I want to see render progress and cancel it, so that a slow machine does not feel stuck.
- As a creator, I want a clear error with Retry when a build or render fails, so that I do not lose my work.

## Acceptance criteria

- [ ] Approving a plan block records the decision (as in slice 3) and starts a build turn: the agent is told the plan is approved and may now write files and render.
- [ ] New agent app tools exist, each with a Zod input: `write_files` (paths relative to the generation's `composition/` folder; absolute paths, `..` and symlink escapes are rejected, tested), `render` (starts a render of the current composition) and `show_result` (shows the finished version in the chat). The agent still has no shell, file or web tools (spawn-arguments test updated, tool list asserted).
- [ ] `render` is allowed only after a plan is approved and only for kind `video`; any other kind returns a tool error to the agent (tested). Image, slider and PDF kinds stay slice 9.
- [ ] A render runs through the `Renderer` capability (ADR 0003): `render({compositionDir, outFile, settings, signal}) -> AsyncIterable<RenderEvent>`, `RenderEvent` = `{type:'progress', fraction, stage?}` | `{type:'done', outFile}` | `{type:'error', error}`. One contract test suite runs against `FakeRenderer` and `HyperframesRenderer`.
- [ ] The chat shows a progress block that updates live (fraction and stage), with a Cancel button. Cancel stops the render process and ends the block as cancelled (tested with the fake renderer and a fake process).
- [ ] When the render succeeds, a result block with a video player replaces the progress block. Playback works for a file in the generation folder without enabling any new Electron privilege (see open question 1).
- [ ] Version v1 is saved under `versions/v1/` with: output file, composition source copy, and a snapshot of `settings.json` and `brief.md`. A `version.json` record is validated by Zod. Numbering starts at 1 and a failed render never creates a version (tested).
- [ ] A failing render (non-zero exit, missing output, missing tool) or a failing agent turn shows an error block with Retry. Retry re-runs the render from the same composition without a new agent turn when the composition is unchanged, otherwise starts a new turn (tested).
- [ ] Only one render runs at a time per app; a second request waits in a queue and shows "Queued" in its progress block (tested).
- [ ] Closing the app mid-render leaves no version and no orphan process; reopening shows the progress block as interrupted with Retry (tested).
- [ ] Intermediate render files are removed after success (ADR 0009) and kept on failure for the diagnostic copy.
- [ ] All of the above except the real Hyperframes run are covered by tests with `FakeAgent` and `FakeRenderer`. The real adapter has an argument-building test, a parser test on recorded output and a manual run.

## Design

- **Capability (ADR 0003): `Renderer`** in `src/main/render/port.ts`. Input type already accepts a `footage` list (empty in v1) so the editing phase needs no new capability. Adapters: `FakeRenderer` (scripted) and `HyperframesRenderer` (`src/main/render/hyperframes.ts`) which runs the pinned module from the slice 2 manifest (`hyperframes.json`) with the downloaded ffmpeg and browser as a separate process (ADR 0015). It builds arguments and parses progress from the tool's output in code; no model is involved.
- **Render queue** (`src/main/render/queue.ts`): one job at a time, states `queued | running | done | failed | cancelled`, `AbortSignal` cancel, kills the process tree. Pure logic, tested with the fake.
- **App tools** (`src/shared/agent-tools.ts`, executed by `src/main/agent/tools.ts`): add `write_files({files:[{path, content}]})`, `render()` and `show_result({versionId})`. `write_files` is jailed to `<generation>/composition/`, size-capped per call. `render` returns a short text result to the agent (started, done, or the error text) so the agent can react to failures. Tool descriptions stay in `tool-descriptions.ts`.
- **Blocks** (`src/shared/blocks.ts`): add `progress` (`{id, jobId, state, fraction?, stage?}`) and `result` (`{id, versionId, kind:'video', file, durationSeconds?, width, height}`). Progress is updated in place by `id` in `chat.ndjson` (last write wins on reload).
- **Versions** (`src/shared/version.ts`): `Version` = `{id:'v1', number, createdAt, outputFile, settingsSnapshot, briefSnapshot}`. Folder: `<generation>/versions/vN/{output.mp4, composition/, settings.json, brief.md, version.json}`. Slice 5 adds the list UI, edits and rollback on top of this record, so v1 is saved exactly as slice 5 expects.
- **Agent session:** the system prompt gains the build rules: write the composition with `write_files`, call `render`, then `show_result`; one output only; fixed canvas size from the destination (a minimal size table in code; full presets in slice 13). Composition authoring guidance is minimal in this slice (style packs and design lint arrive in slice 7).
- **UI:** `ProgressBlock` (Astryx progress, stage text, Cancel, Queued and Interrupted states), `ResultBlock` (video player with controls, file size and duration, "Show in folder" is out of scope), error block reused with Retry. Read `docs/UI-ASTRYX.md` first. Wireframe `#generation`.
- **IPC** (`src/shared/ipc/contract.ts`): `render:cancel` (`{jobId}`), `render:retry` (`{generationId}`), `versions:getFileUrl` or equivalent (see open question 1). Progress and results flow through the existing `chat:event` as blocks, so no new event channel.
- **Data:** the generation state files from slice 3 plus `composition/` and `versions/`. The context summary now lists the version (v1) and its output.
- **Dependencies:** none new. Hyperframes, ffmpeg and the browser module already exist from slice 2.

## Out of scope

- Editing, v2 and later versions, version list, playback of older versions and rollback (slice 5). Gallery and thumbnails (6). Style packs, lint and the automatic fix pass (7). Voice, captions and music (8). Image, slider and PDF output (9). Destination presets and safe areas (13).
- Automatic retry of a failed agent build by the app. Failures are shown; the user chooses Retry or sends a message.

## Tasks

- [ ] `Render` and version schemas (`RenderEvent`, `Version`, `progress` and `result` blocks) + tests
- [ ] `Renderer` port, `FakeRenderer` and contract test suite
- [ ] Render queue: one at a time, cancel, kill process tree + tests with the fake
- [ ] Version store: save v1 folder, `version.json`, snapshots, failed render creates nothing + tests
- [ ] `write_files` tool with folder jail and size cap + tests (escape attempts rejected)
- [ ] `render` and `show_result` tools, plan-approved and kind gates + tests
- [ ] Chat service: approve starts a build turn; render events become progress and result blocks; interrupted-on-reopen handling + tests with `FakeAgent` and `FakeRenderer`
- [ ] IPC: `render:cancel`, `render:retry`, video file access, handlers, wiring
- [ ] `ProgressBlock` and `ResultBlock` with player; Cancel, Queued, Interrupted states
- [ ] Error block Retry for render failures and model failures + tests
- [ ] `HyperframesRenderer`: argument builder, progress parser, missing-tool errors + tests on recorded output
- [ ] System prompt build rules, spawn-argument test for the new tools, intermediate cleanup
- [ ] Manual run with the real CLI and Hyperframes; mark spec done

## Open questions

1. **Playing the video in the renderer.** A local file needs either a custom protocol registered in main (for example `motionwright-file://`, serving only files inside the data folder) or loosening a CSP or `webSecurity`. Either may touch the security setup around `src/main/window.ts`, which is a do-not-touch area without a decision doc. Needs an owner decision and likely a short ADR. Proposal: a read-only custom protocol limited to `<userData>/data/generations/**/versions/**`, with no change to `contextIsolation`, `sandbox` or `nodeIntegration`.
2. **Composition authoring quality.** With no style packs yet (slice 7), v1 output may look generic. Accept that for this slice, or pull a minimal knowledge module forward? Proposal: accept; the roadmap order already covers it.
3. **Canvas size and length before slice 13.** Proposal: a small code table per destination (for example 1920x1080 for YouTube video, 1080x1920 for Short and Reel) and a 60 second cap, replaced by presets in slice 13. Confirm the numbers.
4. **Hyperframes invocation.** The exact CLI command, progress output format and exit codes of the pinned 0.10.25 must be confirmed against the real tool before the adapter task. If it gives no parseable progress, the progress block shows stage text only (no percentage). Confirm that fallback is acceptable.
5. **Automatic fix on render failure.** Should a failed render be fed back to the agent automatically (one retry turn costs tokens) or only on user Retry? Proposal: tool result returns the error to the agent within the same turn (no extra turn), no automatic extra turns.
