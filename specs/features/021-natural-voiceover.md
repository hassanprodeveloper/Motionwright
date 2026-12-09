---
id: 021
title: Natural voiceover (speakable scripts, delivery, refresh)
status: in-progress # draft | approved | in-progress | done
---

## Goal

Narration sounds spoken, not read: varied pace, pauses and emphasis, from scripts written for the ear. Existing videos can be re-voiced into a new version.

## Prior art

Searched GitHub and Hugging Face on 2026-12-09 (details, licences, sizes in `docs/research/021-natural-voiceover.md`): Chatterbox (MIT, retired), Orpheus (Apache-2.0, 3B), Dia and CSM (Apache-2.0, 19 GB), F5-TTS (non-commercial weights), Piper (GPL), Supertonic (OpenRAIL), NeuTTS (non-OSI). No PyTorch wheel exists for macOS Intel. Choice: keep Kokoro (Apache-2.0), add our own delivery layer on top; no new dependency.

## Acceptance criteria

- [ ] `make_voiceover` accepts `lines` (`text`, `delivery`, `pause`) as well as a plain `script`; the prompt tells the agent to write for the ear.
- [ ] A pure planner turns lines or a plain script into speech units: contractions, symbol expansion, long sentences split at clauses, per-line speed, pauses that differ by cue and punctuation.
- [ ] The Kokoro sidecar speaks the units; reported sentence times still cover each line and caption alignment is unchanged.
- [ ] Measured proxy (F0 SD, pause spread, rate CV) improves against the baseline in the research doc.
- [ ] "Refresh voiceover" per generation and "Re-voice all videos" create a NEW version (ADR 0010), skip videos without voiceover with a reason, never auto-render a final for a draft-only item.

## Design

- **Shared:** `src/shared/audio.ts` (`Delivery`, `PauseCue`, `ScriptLine`), `agent-tools.ts`.
- **Main:** `audio/delivery.ts` (planner), `audio/sidecar/speech.py` (speaks units), `audio/narration.ts`, refresh service under `src/main/audio/refresh*`.
- **IPC:** `voiceover:refresh`, `voiceover:refreshAll` (see tasks).

## Out of scope

Voice cloning (ADR 0007), a second TTS engine (deferred, see research), languages other than English.

## Tasks

- [ ] Research doc and spec
- [ ] Delivery planner (tests first)
- [ ] Sidecar speaks units; port and narration use the planner
- [ ] Agent tool schema, description and prompt
- [ ] Measure before and after
- [ ] Refresh service, IPC, UI (single and bulk)
- [ ] Real run on existing generations

## Open questions

- Human listening test is still owed (proxy metrics only).
