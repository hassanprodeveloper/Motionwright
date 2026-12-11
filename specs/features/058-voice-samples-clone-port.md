---
id: 058
title: Port voice samples, own voices, microphone and cloned voiceover to the harness
status: done
---

## Goal

The voice work merged on `main` (archived spec `specs/archive/main/038-voice-samples-cloning.md`, ADR 0027 and 0026) works on the harness: voiceover speaks in a chosen sample voice or the user's own voice through the Chatterbox voice engine, with best-of-N takes per line, in gapless resumable parts (spec 054). Kokoro preset voices are removed (ADR 0027).

## User stories

- As a creator, I want narration in one of the 70 sample voices, previewed before I choose.
- As a creator, I want to add my own voice from a file or record it in the app, and have the agent narrate with it.
- As a creator, I want a long voiceover in my chosen voice to survive timeouts, pauses and restarts like any long job.

## Acceptance criteria

**Voices**
- [x] AC-1: the voice picker and the Library Voices tab list sample voices (voice pack, already on the harness) plus own voices, each with play/pause (one at a time); "No voiceover" stays.
- [x] AC-2: own voices (port of `origin/main:src/main/voices/own.ts`): add a wav, mp3 or m4a of 5–30 s with the "I have the right to use this voice" confirmation; converted to mono 24 kHz wav in the app folder; rename and delete (delete of a voice in use warns). IPC `voices:pickOwn`, `voices:addOwn`, `voices:addOwnFromRecording` (≤ 10 MB), `voices:renameOwn`, `voices:deleteOwn`.
- [x] AC-3: recording in the app (ADR 0026): microphone permission only for `media` audio from the app's own page (`src/main/permissions.ts` port, macOS `askForMediaAccess`), `NSMicrophoneUsageDescription` in `electron-builder.yml`; a Record panel with level meter, 5–30 s limit, playback before saving.
- [x] AC-4: Kokoro preset voices are gone from every picker and from the agent's voice list; kits, elements or payloads that name a preset show "Voice no longer available" with a one-click replacement; the agent is told to pick a sample or own voice.

**Engine and voiceover**
- [x] AC-5: voice engine module (Chatterbox, MIT) ported from main: `modules/manifests/voice-engine.json` (hash-pinned Python, wheels, weights, ~3.5 GB, size shown before install), `scripts/resolve-voice-engine.mjs` + lib, our `chatterbox.py` sidecar (JSON over stdin/stdout, ADR 0017). Setup shows it; when missing, samples still play and voiceover says to install it.
- [x] AC-6: `audio_voiceover` takes `voice` = sample id (`pack-<id>`) or own voice id and speaks through Chatterbox with that reference. Per line: several takes, the best passes the automatic checks (no cut-off, no repeated words, sensible length, no clipping), then post-processing (trim, level) — port of `clone-*`, `takes`, `take-metrics`, `post`.
- [x] AC-7: the 054 machinery applies unchanged: lines grouped into parts with checkpoints (hash includes voice reference and engine version), `Part n of N` progress, pause at a part boundary, resumable after restart, cancel kills the sidecar process tree (`kill-tree` port), joined gapless with the planned pauses; Whisper timings per part as today.
- [x] AC-8: the UI and the agent say voiceover can take minutes on older computers (ETA from `voice-eta` port shown as the job step).
- [x] AC-9: every output carries Chatterbox's watermark (Perth wheel pinned); the About text says so.
- [x] AC-10: tests use fakes; real-engine tests behind `MW_REAL_TOOLS` + `MW_REAL_VOICE_ENGINE=<dir>`; licences in NOTICE / THIRD-PARTY (Chatterbox MIT; soxr LGPL-2.1+ as a separate replaceable wheel, never linked; certifi/tqdm MPL-2.0; pykakasi excluded).

## Design

- **Logic:** `src/main/voices/own*.ts`, `src/main/permissions.ts`, `src/main/tools/packs/audio/clone/**` (engine port, takes, checks, post), a `Voice` port implementation `createChatterboxVoice` replacing `createKokoroVoice` in `audio/live/index.ts`; Kokoro code and its model module removed.
- **IPC:** `voices:*` own-voice channels in the kept voices domain; `permissions` has no IPC (main-process handler).
- **Data:** own voice records (`src/shared/voices.ts`), voice reference in `VoiceoverPayload.voice`.
- **UI:** `AddVoiceDrawer`, `RecordVoicePanel`, `OwnVoicesSection`, `OwnVoiceCards`, `VoiceFilePicker` (port from main's renderer, Astryx); `use-recorder`, `wav` libs.

## Prior art

Our own code on `origin/main` and its research `docs/research/038-voice-cloning.md`: Chatterbox (Resemble AI, MIT code and weights) chosen; XTTS (CPML), F5 (CC-BY-NC), Fish, IndexTTS2 rejected on licence. Sample provenance is still unconfirmed by the owner (blocks publishing the pack, not this port).

## Out of scope

- Publishing the voice-pack Release (owner decision on provenance).
- Installing the 3.5 GB engine through Setup in CI (manual check, as decided on main).

## Tasks

- [x] T1 feat(voices): own voices store, conversion and IPC (AC-2)
- [x] T2 feat(main): microphone permission and Record panel (AC-3)
- [x] T3 feat(modules): voice engine manifest, resolver scripts, Setup card (AC-5)
- [x] T4 feat(audio): Chatterbox sidecar and Voice port with takes, checks and post (AC-6)
- [x] T5 feat(audio): wire clone voice into the chunked voiceover runner; kill tree; ETA (AC-7, 8)
- [x] T6 feat(audio,ui): remove Kokoro presets; "Voice no longer available" replacement; picker and Library list own + sample voices (AC-1, 4)
- [x] T7 docs: watermark note, NOTICE/THIRD-PARTY (AC-9, 10)
- [x] T8 test: real-engine tests behind flags; e2e with a fake engine (AC-10)

## Built notes (review fixes)

- Python sidecars (Chatterbox, Whisper) get `pickEnv()` (the allowlist under `childEnv`) plus their own vars, not `process.env`.
- `voices:addOwn` accepts only absolute paths that `voices:pickOwn` returned (30 min, single use after success), stats with a 50 MB cap first, and passes `file:<path>` to ffprobe and ffmpeg.
- AC-2: new `voices:usage` lists the brand kits that name an own voice; the delete confirm opens with "In use by ...". Chats take their voice from the kit, so kits are the only reference.
- `speech-runtime.json`: only the `kokoro_onnx` wheel and its self-check import were dropped; its other dependencies stay (shared with Whisper/Chatterbox, not proven kokoro-only).
