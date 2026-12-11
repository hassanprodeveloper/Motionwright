---
id: 054
title: Long-form work in parts, and carrying on after a break
status: done
---

## Goal

The agent makes long things (a 10-minute narrated video, a long voiceover) part by part, and when something breaks (a timeout, a crash, the app closing, a failed render) it carries on from the last finished part instead of starting again or stopping silently.

## User stories

- As a creator, I want a 10-minute explainer with a voiceover, so I'm not limited to 3-minute videos.
- As a creator, I want a long voiceover to never fail from a timeout, and to see "Part 3 of 9" while it is made.
- As a creator, if the app closes, my laptop sleeps or a part fails, I want the agent to pick up where it left off without me re-explaining.

## Today (why)

- The whole script goes to Kokoro in one process call with a fixed 300 s limit (`audio/live/sidecar.ts`); a slow machine loses all the audio. Whisper has the same single 300 s call.
- Cancelling a voiceover does not stop the Python process (the job signal never reaches it).
- One video is one composition, capped at 60–180 s per target; there is no tool to join parts.
- After a restart, jobs that were running become `interrupted`, the session goes `needs-you` and a cut-off turn goes `idle`: the agent stops until the user acts.

## Acceptance criteria

**Voiceover in chunks** (`src/main/tools/packs/audio`)
- [x] AC-1: the delivery plan is split into chunks of whole sentences, each at most ~40 s of speech (chars-per-second estimate at the chosen speed); a chunk never ends inside a sentence: a sentence longer than a chunk is a chunk of its own (Kokoro splits it internally); no chunk is empty.
- [x] AC-2: each chunk is one sidecar call with its own timeout (scaled to its length, min 60 s, max 300 s); the job reports `Part n of N` with progress n/N.
- [x] AC-3: each finished chunk is saved atomically (temp file then rename) to the job's scratch folder with its timings (`chunk-<n>.wav`, `chunk-<n>.json`, the JSON holding a hash of chunk text + voice + speed); a retried or recovered job skips chunks whose files are present and whose hash matches, and the result is identical to a run with no break.
- [x] AC-4: chunks are joined into one `voiceover.wav` with the pause between them kept; sentence and word times are offset by the chunk start, so `timings.json` matches the joined file (within 20 ms per sentence).
- [x] AC-4b: the joined voiceover is continuous: chunks are joined sample by sample (raw PCM, same rate, no resampling, padding or fades); the silence at a chunk boundary equals the planned `pauseAfter` of the last unit, exactly as between units inside a chunk (each chunk is planned with its last pause 0, so the sidecar adds no trailing gap and none is doubled); a fake-sidecar test compares chunked and single-call length (+-1 frame per boundary) and sentence times; a real-program test (`MW_REAL_TOOLS`, `live/speech.real.test.ts`) asserts no silence longer than the planned pause + 50 ms.
- [x] AC-5: Whisper runs per chunk (same timeout rule) and words are offset the same way; precision stays `word` when the transcriber is installed.
- [x] AC-6: cancelling the job kills the running sidecar process within 2 s; a timeout fails only that chunk and the job error names the part ("Part 4 of 9 took too long").
- [x] AC-7: the script limit rises from 6000 to 30000 characters (~30 min of speech); `lines` from 120 to 600.

**Video in segments** (`src/main/tools/packs/video`)
- [x] AC-8: a video can be built as numbered segments (`video_write` takes an optional `segment`), each its own composition in `<work>/segments/<n>/`, each within the target's per-render cap.
- [x] AC-9: `video_render_draft` / `video_render_final` render one segment per job (`segment` input); segments of one video can render at the same time as far as the render lane allows.
- [x] AC-10: new tool `video_join` (async job, render lane): joins finished segment renders in order with ffmpeg (stream copy when codecs match, re-encode fallback otherwise), lays one voiceover track over the whole length when given, and saves the result as a new version of the video output. It fails with a clear message naming any missing segment.
- [x] AC-11: a joined video has a total length cap per target (`maxJoinedSeconds`, default 30 min) separate from the per-segment `maxSeconds`.
- [x] AC-12: the video skill teaches the long-form method: voiceover first, plan one segment per scene group using the sentence times, write and render segments, check each, join, then final check.

**Carrying on after a break** (`src/main/harness`, `src/main/jobs`, `src/main/boot`)
- [x] AC-13: a job runner can declare itself `resumable`; at boot, an `interrupted` resumable job is re-queued automatically (as a retry, `retryOf` set, same scratch folder) up to 2 times, then it fails with a plain reason.
- [x] AC-14: the session that waited on that job keeps waiting on the retry (its `waitingOn` swaps the id) and stays `working`, so auto-resume continues it when the retry ends.
- [x] AC-15: a session whose turn was cut off by a restart (status `working`, nothing queued) gets one automatic recovery turn at boot with a `<recovery>` message: what was running, the plan checklist and the last tool results. The agent continues from the first unchecked plan step and does not redo checked ones.
- [x] AC-16: a turn that fails for a temporary reason is continued automatically (same engine session through `--resume`, so the chat context is kept; jobs already queued keep running locally meanwhile). The failure is sorted into one of four kinds, each with its own rule:
  - **offline** (no internet / DNS / connection refused): the session waits, showing "Waiting for the internet". It retries when the network comes back (Electron `net.isOnline()` polled every 15 s, plus a check on wake; Electron's main process has no `online` event), with no retry count while offline.
  - **usage limit** (Claude usage or plan limit): it waits until the reset time the engine reports, or 1 h when none is given, showing "Claude usage limit reached. Will carry on at HH:MM". This wait does not count as a retry.
  - **rate limit / overloaded / engine crash**: back-off of 30 s, 2 min and 10 min, at most 3 times.
  - **not temporary** (auth needed, invalid input, engine not installed): no retry; the user sees the plain reason, as today.
- [x] AC-16b: when the computer sleeps or wakes, pending waits are re-checked on wake (`powerMonitor` `resume`). Pending waits survive an app restart: they are saved with the session as `state.resumeAt`, and on boot they are handled like AC-15. The user can cancel any wait from the chat notice, and sending a new message also cancels it.
- [x] AC-16c: classification is tested from real Claude CLI failure lines (fixtures) for each kind.
- [x] AC-17: setting `continueAfterBreak` (default on) controls AC-13/15/16; off restores today's behaviour (needs-you, no automatic turn).
- [x] AC-18: automatic recovery never loops: a session gets at most one recovery turn per boot and at most 3 back-off retries per original turn (offline and usage-limit waits are not counted, but each one retries only once per reconnect or reset); every automatic turn is labelled in the chat ("Carrying on after the app closed").
- [x] AC-19: the harness rules tell the agent to keep the plan checklist current for any work longer than one job (one step per part), so recovery knows where it is.

**Pause and continue (user in control)**
- [x] AC-21: a session can be **paused**. Its queued jobs are held (they keep their place, new status `paused`). A running resumable job stops at its next part boundary and keeps its checkpoints, while a running job that can't resume finishes its current job. Pending waits and automatic retries stop, and no automatic turn starts. The session status shows `paused`.
- [x] AC-22: **continue** releases held jobs in their original order and starts one turn with a `<resumed>` message (plan checklist and what was held), and the agent carries on from the first unchecked step.
- [x] AC-23: the user can pause or continue in three ways: a Pause/Continue button in the chat header and the queue sheet, by saying it in the chat ("pause", "stop for now", "continue", "carry on"), or with the agent's tools `jobs_pause_session` / `jobs_continue_session`. Pausing while a turn runs stops that turn at once (the button) or right after the pause tool call (the agent); running jobs are not killed: a resumable job stops at its next part boundary with its finished parts kept. Chat words work through the agent choosing the pause tools (no keyword parser).
- [x] AC-24: **stop** (different from pause) cancels the session's queued and running jobs and any waits; the checkpoints are kept, so a later "continue" can still reuse finished parts.
- [x] AC-25: pause state survives a restart; a paused session gets no recovery turn at boot (AC-15) until the user continues.
- [x] AC-26: the queue can also be paused as a whole ("Pause all"), which holds every queued job app-wide; running jobs finish their current part.

**Housekeeping**
- [x] AC-20: stray `specs/features/*.md-E` backup files are removed.

## Design

- **Logic:** `audio/chunks.ts` (split plan into chunks), `audio/stitch.ts` (join WAVs, offset timings), voiceover runner loops chunks with checkpoint files; `Exec` gains a `signal`. `video/segments.ts` (paths, list), `video/join-runner.ts` (ffmpeg concat via the creative host). `jobs/recover.ts` re-queues resumable jobs; `boot/stale.ts` becomes `boot/recovery.ts` (queues recovery turns); `turn/auto-retry.ts` (back-off schedule through the clock port; runs the existing manual `createRetry` from `turn/retry.ts`, so automatic and manual retry share one path).
- **IPC:** `settings:get/set` gains `continueAfterBreak`. `chat` block kind `notice` reused for "will try again" / "carrying on" lines (new kind only if `notice` lacks a cancel action).
- **Data:** `JobRunner.resumable?: boolean` (kernel `tools/types.ts`); `Job.attempt` (int, default 0); `SessionState.resumeAt` (`{ kind: 'offline' | 'usage-limit' | 'backoff', at?: iso, attempt }`, optional); engine failure kind added to the turn-end result (`engine/claude-cli/failure.ts` already parses failures); settings schema field; video target `maxJoinedSeconds`. No session schema change (plan checklist already exists).
- **UI:** retry notice with a Cancel button in the chat log; "Part n of N" already shows through job progress; setting toggle on the Settings page.

## Prior art

Searched 2026-12-11 (official READMEs/docs only).
- **hexgrad/kokoro** (Apache-2.0, already used): `KPipeline` splits on newlines, then at 510 phonemes preferring sentence punctuation, then `:;`, then `,—`; truncates beyond 510. Kept: our chunks are groups of whole delivery units, so Kokoro's own splitter still handles each unit; we only add the outer chunk loop.
- **arpecop/kokobook** (MIT) and **mchen04/Epub_Listener** (MIT): resumable long-form Kokoro audio; pending work list shrinks as chunks finish, finished files written atomically, settings checked before reuse, ffmpeg reassembles. Adapted as a design (not code): checkpoint file per chunk keyed by a hash of chunk text + voice + speed, written atomically (temp then rename), reused only when the hash matches.
- **ffmpeg concat demuxer** (LGPL program called as a separate process, ADR 0005; https://ffmpeg.org/ffmpeg-formats.html#concat): needs identical streams, codecs and time bases; `ffconcat version 1.0` list, `safe` on. Used with stream copy; re-encode fallback when ffprobe shows settings differ (all segments come from the same HyperFrames settings, so copy is the normal path).
- Nothing found does harness-level crash recovery for an agent session; built on our job queue and auto-resume.

## Out of scope

- Splitting other jobs (image export, logo) into parts; they are short.
- Resuming half of one HyperFrames render (a segment re-renders whole; segments keep that short).
- Cloud or paid voices.

## Tasks

- [x] T1 chore: remove stray `.md-E` spec backups (AC-20)
- [x] T2 fix(audio): pass the job signal to the sidecar and kill it on cancel (AC-6 part)
- [x] T3 feat(audio): split the delivery plan into chunks (AC-1)
- [x] T4 feat(audio): join chunk WAVs and offset timings (AC-4)
- [x] T5 feat(audio): speak and transcribe per chunk with checkpoints and Part n of N (AC-2, 3, 5, 6)
- [x] T6 feat(audio): raise script and line limits (AC-7)
- [x] T7 feat(video): segment folders and `segment` input on write and render (AC-8, 9)
- [x] T8 feat(video): `video_join` tool with ffmpeg concat and voiceover track (AC-10, 11)
- [x] T9 feat(video): long-form method in the video skill (AC-12)
- [x] T10 feat(jobs): resumable runners re-queued at boot with attempt cap (AC-13, 14)
- [x] T11 feat(harness): recovery turn at boot for cut-off sessions (AC-15, 18)
- [x] T12a feat(engine): sort turn failures into offline / usage-limit / transient / permanent with reset time (AC-16c)
- [x] T12b feat(harness): wait-and-continue per failure kind with a cancellable chat notice, saved `resumeAt` (AC-16, 18)
- [x] T12c feat(main): network-back and wake-from-sleep triggers; saved waits picked up at boot (AC-16b)
- [x] T13 feat(settings): `continueAfterBreak` toggle (AC-17)
- [x] T14 feat(harness): plan-checklist rule for multi-part work (AC-19)
- [x] T14b feat(jobs): `paused` status, hold and release per session and for the whole queue, part-boundary stop (AC-21, 26)
- [x] T14c feat(harness): session pause, continue and stop, with a `<resumed>` turn; pause survives restart (AC-22, 24, 25)
- [x] T14d feat(tools,ui): `jobs_pause_session` / `jobs_continue_session` tools, chat-header and queue-sheet buttons, `jobs:pause`/`jobs:continue`/`jobs:pauseAll` IPC (AC-23)
- [x] T15 test(e2e): long-form (10+ minute voiceover with a forced break, 3-segment join with fakes, real tests behind `MW_REAL_TOOLS`) and recovery/pause (`compose/recovery.e2e.test.ts`)

## Open questions

- Recovery turns spend the user's Claude usage without them asking. Recommended: on by default (the user asked for it), labelled in chat, one per boot. Can be turned off.
