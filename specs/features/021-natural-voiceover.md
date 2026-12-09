---
id: 021
title: Natural voiceover (speakable scripts, delivery, refresh)
status: done # draft | approved | in-progress | done
---

## Goal

Narration sounds spoken, not read: varied pace, pauses and emphasis, from scripts written for the ear. Existing videos can be re-voiced into a new version.

## Prior art

Searched GitHub and Hugging Face on 2026-12-09 (details, licences, sizes in `docs/research/021-natural-voiceover.md`): Chatterbox (MIT, retired), Orpheus (Apache-2.0, 3B), Dia and CSM (Apache-2.0, 19 GB), F5-TTS (non-commercial weights), Piper (GPL), Supertonic (OpenRAIL), NeuTTS (non-OSI). No PyTorch wheel exists for macOS Intel. Choice: keep Kokoro (Apache-2.0), add our own delivery layer on top; no new dependency.

## Acceptance criteria

- [x] `make_voiceover` accepts `lines` (`text`, `delivery`, `pause`) as well as a plain `script`; the prompt tells the agent to write for the ear.
- [x] A pure planner turns lines or a plain script into speech units: contractions, symbol expansion, long sentences split at clauses, per-line speed, pauses that differ by cue and punctuation.
- [x] The Kokoro sidecar speaks the units; reported sentence times still cover each line and caption alignment is unchanged.
- [x] Measured proxy (F0 SD, pause spread, rate CV) improves against the baseline in the research doc, for a script written for the ear (F0 SD 3.71 to 4.34, pause SD 0.07 to 0.21 s, rate CV 0.12 to 0.21). The deterministic refresh of an old script improves rhythm only (pause SD 0.14 s, rate CV 0.15), not pitch.
- [x] "Refresh voiceover" per generation and "Re-voice all videos" create a NEW version (ADR 0010), skip videos without voiceover with a reason, never auto-render a final for a draft-only item.

## Design

- **Shared:** `src/shared/audio.ts` (`Delivery`, `PauseCue`, `ScriptLine`), `agent-tools.ts`.
- **Main:** `audio/delivery.ts` (planner), `audio/sidecar/speech.py` (speaks units), `audio/narration.ts`, refresh service under `src/main/audio/refresh*`.
- **Refresh:** `audio/refresh.ts` recovers the text (saved `audio/voiceover.json`, else captions, else a transcript of the soundtrack), speaks it again, fits the length to the old narration (`refresh-fit.ts`) so scenes still line up, rebuilds soundtrack and captions, and restores the audio folder on failure. `chat/refresh-voiceover.ts` then renders a draft as a NEW version (`saveDraft({ newVersion })`, never replaces a draft) and a final only when the version it started from was final.
- **IPC:** `voiceover:list` (videos and why one is skipped) and `voiceover:refresh {id}`; bulk "Re-voice all videos" is a loop in the renderer, so each video has its own state and Retry.
- **UI:** `VoiceoverPanel` on the Storage page, `RefreshVoiceButton` in the version drawer; shared state components.

## Out of scope

Voice cloning (ADR 0007), a second TTS engine (deferred, see research), languages other than English.

## Tasks

- [x] Research doc and spec
- [x] Delivery planner (tests first)
- [x] Sidecar speaks units; port and narration use the planner
- [x] Agent tool schema, description and prompt
- [x] Measure before and after
- [x] Refresh service, IPC, UI (single and bulk)
- [x] Real run on existing generations

## Open questions

- Human listening test is still owed (proxy metrics only).

## Verification (2026-12-09)

- `pnpm check` green. Real contract run of the Kokoro and Whisper adapters (`MW_REAL_SPEECH=1`): 6 tests pass.
- Real refresh (`refresh.real.test.ts`) on this machine: of the 4 generations, `0830cadd` (preset voice, final) got v2 (draft and final, 48 s on an Intel i9); `e110447e`, `c0f8cbb9` and `f352333d` have no voiceover and were skipped with that reason. v1 is byte-identical afterwards; v2 has the same length (8.1 s), its note says "Voiceover refresh", and caption starts match the audio within 0.02 s.
- Not run: a full agent turn through the Claude CLI with the new prompt (the prompt is only tested as text), the UI in the running app, Windows, Apple silicon.
- Known limits: a refreshed old video keeps what the old audio said (a brand name that was mispronounced stays); scenes are timed to the old sentence times, so only the total length is kept, not each scene boundary.
