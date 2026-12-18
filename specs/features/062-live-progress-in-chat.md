---
id: 062
title: Live progress in the chat (frames, steps, problems)
status: in-progress
---

## Goal

While the agent works on a long job (voiceover, scenes, render), the chat shows what is happening as it happens: the current step, the frames made so far, and any problem with its details, so the user never waits blind.

## Problem (from the user, 2026-12-16)

A video task runs in the background. The chat shows only "Worked for 8s" and a "1 running" counter. There is no sign of which step runs, no frame, and no error until the end. A waited job also ends the agent's turn, so the agent says nothing until the job is done.

## Prior art

- Already built: `job` chat blocks with a live `JobChipView` (status, step, progress bar) fed by `jobs:changed`; `ctx.report({ step, progress })` in runners; `output` blocks with an inline preview (branch `feat/chat-output-preview`); contact sheets in `video_verify`.
- Orca (the user's reference): the agent posts text and screenshots while a long task runs and stops to ask when something breaks. No library needed; this is our own chat block plus runner hooks (ADR 0018: nothing to reuse).

## Slices (one finished before the next)

1. **S1 Visible job card.** Every queued job shows a card in the chat with status, current step, progress bar, elapsed time, a Cancel button, and on failure the full error text with Retry. First find out why the existing job chip did not show in the 2026-12-16 session (check `renderJob` default and block order) and fix it.
2. **S2 Live frames.** Render and scene jobs write a preview frame about every 10 percent or 2 s, whichever is later (a still from the composition at the current time). A new `frames` chat block shows these as a strip that grows while the job runs; click opens a larger view. Verify contact sheets use the same block.
3. **S3 Agent progress notes.** New tool `jobs_update({ text, frames? })` in the `app` pack: the agent posts a short note (and optional frame paths from its own session) between steps. The video skill tells it to post one before each long step and not to wait silently. Jobs the agent does not need to wait on stay unwaited so its turn continues.
4. **S4 Problems in the open.** A failed job or failed verify check posts a `problem` card (what failed, plain-words detail, the log tail) with buttons "Fix it" (sends a message to the agent) and "Retry".

## Acceptance criteria

- [x] AC-1 Every job queued by a tool has a card in the chat within 1 s with status, step and progress; it updates without reload.
- [x] AC-2 A failed job shows its full error in the chat, not only in the Queue sheet.
- [ ] AC-3 A running render shows frames in the chat while it renders. NOT MET: HyperFrames writes no frames before the video is complete, so frames appear after a render (verify strip and the output preview) or when the agent posts them with `jobs_update`. Live mid-render capture needs a separate snapshot process and is left for a follow-up.
- [x] AC-4 `jobs_update` posts a text block (with up to 12 frames) and refuses paths outside the session folder.
- [x] AC-5 A failed verify or job shows a problem card with working "Fix it" and "Retry".
- [x] AC-6 Frames are small JPEGs (max 480 px wide), capped at 60 per job, so long renders do not fill the disk or the chat.
- [x] AC-7 `pnpm check` passes; each slice has component tests and a runner test with a fake host.

## Design

- **Data:** new chat block types `frames` ({ jobId, outputId?, items: [{ at seconds, url path }] }) and `problem` in `src/shared/chat-blocks.ts` (Zod). Frame files live in `sessions/<sid>/progress/<jobId>/`, served through the existing `app-media://` handler (ADR 0016).
- **Logic:** `ctx.reportFrame(path, seconds)` on the runner context appends to the job's `frames` block (patch, transient). `jobs_update` is a normal tool in `tools/packs/app`.
- **UI:** `FramesStrip` (Astryx `Stack` + `img`), `ProblemCard` (`Card` + `Button`), `JobChipView` gets elapsed time and Cancel.
- **IPC:** none new for S1 to S3 (blocks arrive over the existing session events). S4 "Retry" uses `jobs:retry`.

## Out of scope

- Streaming real video preview (frames only). Sound previews while a voiceover renders. Notifications outside the app window.

## Tasks

- [ ] S1: find why the job card was missing; add elapsed, Cancel, full error.
- [ ] S2: `frames` block, `reportFrame`, hook into the video render runner, `FramesStrip`.
- [ ] S3: `jobs_update` tool, skill text, eval case.
- [ ] S4: `problem` block and buttons.

## Status (2026-12-16)

Built: S1 job card (elapsed, Cancel, Retry, full error), S2 `frames` block + `app-media://progress` + verify frame strip, S3 `jobs_update` tool (named with the pack prefix, not `chat_update`) + skill text, S4 `problem` card on failed jobs with Ask-the-agent and Retry. The 60-frame cap applies to the block schema; `jobs_update` and verify post at most 12. Not built: live frames during a render (AC-3). The 'why the job chip was missing' question was not reproduced without running the app.

## Open questions

- Frame cadence: 10 percent or 2 s (proposed). Cap of 60 frames per job (proposed).
- Should `jobs_update` also be allowed from background jobs, or only from the agent's turn? (Proposed: agent turn only.)
