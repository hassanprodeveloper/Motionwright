---
id: 047
title: Progressive background voiceover (job queue, resumable chunks, live status)
status: done # draft | approved | in-progress | done
---

## Goal

`make_voiceover` never times out and never freezes the computer: it queues a background job, the agent carries on, the user sees live progress, and the finished voiceover is handed to the agent as a normal follow-up turn.

## Root cause (measured, see `docs/DECISIONS-FOR-REVIEW.md` for the numbers)

- The tool was one blocking call: Kokoro speaks every unit inside ONE sidecar process, then faster-whisper transcribes, then ffmpeg mixes. The sidecar is killed after a fixed 300 s (`execWithInput`), and the agent waits for the whole chain.
- Kokoro on the dev Intel i9 Mac (16 threads, CPU only) runs at about 1.0x to 1.1x real time once warm and 2x to 6x for the first lines. A 60 s script is therefore 60 to 130 s of speaking time plus about 4 s model load, plus whisper, plus a second full pass when "Refresh voiceover" fits the length. On a normal laptop under load that passes 300 s.
- Nothing is kept when it fails: all lines are lost and the tool replaces the whole soundtrack, so the agent could not work in pieces.
- Not reproduced here: whether the Claude CLI itself ever gives up on a long MCP tool call (its own limit is configurable, `MCP_TOOL_TIMEOUT`); the app-side 300 s kill is a confirmed bound.

## Prior art

- Kokoro-FastAPI (Apache-2.0, remsky): splits at sentence boundaries into token-bounded chunks (175 to 450 tokens) and stitches; says smaller chunks add intonation artifacts. Inspiration only: our planner already speaks each unit separately, so chunk = planner unit keeps today's prosody.
- kokoro-onnx (MIT, already used): `create_stream` exists but yields per text split, no resume or progress contract. Not used.
- p-queue (MIT): concurrency and AbortSignal. Not added: we also need per-job state, progress, ETA and cancel of queued jobs (about 80 lines), and a new dependency would change the lockfile.
- Bull/BullMQ need Redis. Not usable in a desktop app.
- Decision: small in-process queue (`src/main/jobs/queue.ts`), chunk files on disk for resume, stitching in Node.

## Acceptance criteria

- [x] `make_voiceover` returns within a second with "queued", the line count and what to tell the user. It never blocks on synthesis.
- [x] The sidecar speaks one planner unit at a time into its own WAV and reports each as it finishes; the model loads once per process; it runs at low priority with at most half the CPU threads.
- [x] A failed or stalled run keeps finished chunks and retries only the missing ones (up to 3 runs); the stall limit is "no chunk for 3 minutes", not a total time.
- [x] Chunks are stitched in Node: edge silence trimmed, 10 ms fades (no clicks), level matched to the median chunk within 3 dB, pauses exactly the planner's `pauseAfter`; sentence and caption times come from the stitched timeline.
- [x] Stitched output vs a single-pass render of the same script: join gaps equal the planned pauses, loudness step at joins and pitch and rate variation within the single-pass range (measured, reported).
- [x] One voice job runs at a time (queue limit 1, others show Queued). Renders already run one at a time.
- [x] A `voiceover` chat block shows "Voiceover 7 of 22 lines", elapsed, rough time left from the measured real-time factor, Cancel; it is also in the "N running" pill and on the Activity page; it survives navigation (saved in the chat).
- [x] When the measured speed is slower than real time, the card says this computer is slower, work continues in the background and the video is ready when it finishes. The agent's tool result and system prompt say the same; the agent never reports a timeout.
- [x] When the job finishes the app writes the soundtrack, captions and meta, marks the card done and sends the agent one silent follow-up turn with the real sentence times (queued behind a running turn).
- [x] Delivery planner, lines/delivery/pause, caption timing, re-voice versions, locked fields behave as before; Refresh voiceover uses the same resumable chunks.

## Design

- **Logic:** `audio/stitch.ts` (pure), `audio/chunk-store.ts`, `audio/speak-chunks.ts` (retry loop), `audio/voice-eta.ts` (pure), `jobs/queue.ts`, `audio/voice-job.ts`; sidecar command `speak_chunks`; `execStream` (idle timeout, below-normal priority).
- **Chat:** new `voiceover` block (Zod in `shared/blocks.ts`), `VoiceoverBlock` card, `runningItems`, Activity derive.
- **IPC:** `voiceover:cancel` ({ id }).
- **Data:** chunks and `chunks.json` in `<generation>/audio-work/voice/`, removed after the job.

## After the merge with the voice engine (spec 038)

The Kokoro preset engine this spec was measured on no longer exists (038 removed it), so the design now runs on the Chatterbox engine:

- The chunk is one take of one planner unit; the engine sidecar (`chatterbox.py`) writes each take to its own WAV and reports it as it finishes. It runs at low priority with at most half the cores (`threads`), and is stopped after 10 minutes with no take (a CPU take can take over a minute; the 3 minute limit was measured for Kokoro).
- Resume: a background job speaks with `resumable: true`. Takes are named by the voice reference, seed and text, finished takes stay on disk after a failure or a cancel, a retry (up to 3 runs without a new take) and a repeated `make_voiceover` only speak the missing ones. A non-job run (no queue wired) keeps 038's behaviour: cancel removes its files.
- Stitching: `clone-assemble.ts` joins the cleaned lines with `stitch.ts` (fades, level match, exact planned gaps). Progress and the time estimate come from `voice-progress.ts` (takes found on disk are not measured). Finished takes are also kept after a successful run (038: the user can swap a take).
- Real-app run with Chatterbox after the merge (2026-12-10, Intel i9, load average 5 to 46, 24 lines, 2 takes each, Zephyr): a take took 8 to 20 s (median 13 s, about 11x real time), the first take about 80 s with the model load, so the 10 minute stall limit stays (about 7x the worst take seen). `make_voiceover` returned in 1 to 12 s. The card showed "N of 24 lines", elapsed, time left and the slow-computer note; the Activity page and the pill showed the job. Cancel (real button click) stopped the engine within 3 s and kept 14 takes; the next run reused all 14. After killing the app mid-job the card showed Interrupted at 12 of 24 and the next run reused all 24 takes already on disk for those 12 lines. Stitched 53.4 s: 32 joins (gaps 80 to 930 ms, median 310 ms), level step at joins 0.43 dB mean and 1.84 dB max, no sample step at join edges above 0.03, sentence starts 94 ms before the audible onset on average (max 156 ms). The draft (54.4 s with audio) was rendered. Defect fixed: a cancelled or failed earlier job was counted as "ahead" in the queue, so the agent was told it was queued behind another voiceover. Still needs a human listening test.

## Out of scope

- Resuming a job after the app restarts (the card shows Interrupted; calling the tool again reuses finished chunks).
- Streaming playback while synthesising.

## Tasks

- [x] stitch, ETA, job queue (pure, tested)
- [x] sidecar chunks, streaming exec, resumable speak
- [x] voice job, non-blocking tool, notify agent
- [x] block, card, pill, activity, cancel
- [x] verify in the real app, docs, Traject

## Measured results

Machine: Intel i9-9980HK Mac, 16 threads, CPU only, other work running (load average 8 to 25). Script: 22 lines (52 s of speech), voice `af_heart`.

**Stitched vs single pass** (same chunks; single pass = the old join: raw engine audio plus the planner's silence). `stitch.real.test.ts` with `MW_REAL_SPEECH=1`, analysed with Praat (parselmouth) and a numpy script.

| Metric                                                      | Single pass (old)     | Stitched (new)        | Planned                    |
| ----------------------------------------------------------- | --------------------- | --------------------- | -------------------------- |
| Duration                                                    | 53.5 s                | 52.0 s                |                            |
| Joins (silences of 80 ms or more)                           | 30                    | 30                    | 21 pauses, 9 clause pauses |
| Gap mean / SD                                               | 489 / 236 ms          | 443 / 219 ms          | 398 / 207 ms               |
| Gap min / max                                               | 101 / 1024 ms         | 101 / 910 ms          |                            |
| Level step between neighbouring segments (mean / p95 / max) | 0.62 / 1.25 / 1.44 dB | 0.39 / 1.09 / 1.37 dB |                            |
| Segment level SD                                            | 0.51 dB               | 0.33 dB               |                            |
| Largest sample step within 5 ms of a join                   | 0.165                 | 0.170                 |                            |
| Sample value at speech start after a gap                    | 0.0104                | 0.0105                |                            |
| F0 SD / range p5-p95 (semitones)                            | 4.41 / 12.17          | 4.34 / 11.63          |                            |
| Speaking-rate CV                                            | 0.204                 | 0.194                 |                            |
| Pause SD / distinct lengths                                 | 0.23 s / 8            | 0.21 s / 5            |                            |

Reading: join gaps are now closer to the planner's pauses (the engine's own tail silence no longer adds about 90 ms to each); level steps at joins are no larger (Kokoro already holds levels within about 1 dB, so the 3 dB level match changes little by design); there is no click (join edges start near zero, equal to the single pass); pitch and rate variation are within about 5 percent of the single pass (the small drop is mostly the shorter pauses). Gaps are shorter on average than before, so a refreshed video is about 3 percent shorter; Refresh already fits the length.

**Real app (Electron, real Claude turns, real Kokoro, generation "intro video for kine").**

| Run                                                             | Result                                                                                                                                                                                         |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tool call `make_voiceover`                                      | returned in about 4 s with "queued" (before: blocked until the end or the 300 s kill)                                                                                                          |
| Voiceover, load average about 14, 22 lines                      | 87 s elapsed for 52 s of speech, card showed "13 of 22 lines", "about 18 s left" and the slow-computer note                                                                                    |
| Voiceover with 16 CPU hog processes added (`yes`), from scratch | 126 s elapsed (about 2.4x real time), card and Activity row updated live, UI answered CDP calls in 1 to 2 ms after the first (396 ms and 246 ms spikes)                                        |
| Agent                                                           | ended its first turn with the honest "still being made in the background, longer on a slower computer" message instead of failing; a second turn started by itself when the voiceover finished |

Not measured: the same script with the old code on this machine (the old path is gone; its fixed 300 s limit is a code fact, and the 12-line bench took 100 s here), Windows and low-end laptops, a human listening test of the stitched narration.

Cancel: the Cancel button is covered by unit tests (queue, voice jobs, IPC) but my scripted click in the real app hit a non-button element and did not cancel, so cancel is not verified by hand in the running app. Also not verified: resume after an app restart (the card shows Interrupted; chunks stay on disk), the packaged (non-dev) app, and whether the Claude CLI has its own MCP tool timeout.
