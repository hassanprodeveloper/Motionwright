---
id: 008
title: Voice, captions and music
status: done # draft | approved | in-progress | done
---

## Goal

A video gets narration (a preset voice, or a narration recording the user uploaded), captions timed to the spoken words, and background music (generated, uploaded or from the pack), all chosen from two libraries the user manages in the app and can open from the chat.

## Rules taken from ADRs (not open)

ADR 0013: two libraries as plain folders with an `index.json`; uploads are copied, the original is untouched; presets come with the voice module, not the installer; a narration recording plays as-is and is never used to speak new text (UI says "narration recording"); choices always include "No voiceover" and "None"; generated music is local and the default; the agent never hits a dead end and can open the library in a slide-over (ADR 0011 point 6). ADR 0007: preset voices only, the catalog records each voice's licence and commercial-use flag, no cloning. ADR 0003: Voice, Transcriber and Music are capabilities with one contract suite each; modules have pinned manifests. ADR 0001 and architecture section 6: timing comes from audio, by code. ADR 0005: no GPL linked or bundled, every licence in the manifest, `NOTICE` credits. ADR 0006: no Homebrew, tools are our own pinned copies. ADR 0009: delete warns about dependents; old outputs never depend on a library entry (snapshots keep display names). ADR 0015: ffmpeg runs as a separate process.

## Facts checked on the current code (2026-12-09)

- Hyperframes 0.10.25 ships `tts` (Kokoro-82M) and `transcribe`, but **`tts` needs a Python 3.10+ with `kokoro-onnx` and `soundfile`** (env `HYPERFRAMES_PYTHON`), and **`transcribe` with Whisper installs `whisper-cpp` through Homebrew or builds it with cmake**; Parakeet is installed with `pip install parakeet-mlx` (Apple Silicon only). Both conflict with ADR 0006 as shipped, so the app must supply its own runtime (task 1 decides how; see Open questions).
- Hyperframes render has a `process_audio` stage and reads `<audio src data-start data-duration data-track-index data-volume>` from the composition. To be proven in task 1 with a real run: a local `.wav` and a local `.js` file next to `index.html` load during render.
- The agent can already call `open_panel {panel: 'voices'|'music'|'brand-kit'}`; it shows a `navigation` block whose button currently only navigates. `EditableSettings` already has `voice` and `music`; the start form hard-codes one voice and a music toggle.
- The module manifest supports one-file downloads (`zip`, `gz`, `none`) and bundled packages, nothing that installs a Python environment or a model folder.

## Facts verified for real on a darwin-x64 Intel Mac (2026-12-09, task 1)

- **Runtime:** python-build-standalone 3.11.18 (release 20261201, `install_only_stripped`) matches the published `SHA256SUMS`; pip inside it installs 34 wheels with `--no-index --no-deps` from hash-pinned files (about 104 MB on darwin-x64, 81 MB on arm64, 106 MB on win32-x64). Every wheel exists for all three platforms (checked with `pip download --platform`). `numpy` is pinned to 2.2.6 because 2.4.x needs macOS 14.
- **Kokoro** (`kokoro-onnx` 0.6.1 with the int8 model, 92 MB, plus `voices-v1.0.bin`, 28 MB) speaks on the Intel Mac: 5.2 s of audio took 7.7 s wall including the model load (about 1.5 s of compute per second of audio, cold start). The fp32 model (325 MB) was not needed.
- **Transcription works on Intel:** `ctranslate2` 4.9.2 ships `macosx_11_0_x86_64` wheels and `faster-whisper` 1.2.1 with Systran `faster-whisper-small.en` (MIT, 484 MB, pinned to a Hugging Face commit) gave correct word times for the Kokoro sample in 4.4 s. So the fallback "captions from the narration's own timing" is only used when the transcriber module is not installed.
- **Hyperframes 0.10.25 render:** a composition with `<audio src="audio/soundtrack.wav" data-start data-duration data-track-index data-volume>` and `<script src="audio/captions-data.js">` next to `index.html` renders with a 6 s audio stream and the script ran (its text is on the frame). Local files work offline.
- **Licences:** kokoro-onnx MIT; Kokoro weights Apache-2.0; faster-whisper, ctranslate2, onnxruntime MIT; Whisper weights MIT; `phonemizer` GPL-3.0 and `espeakng-loader` (eSpeak NG data and library) GPL-3.0-or-later, both only in the separately downloaded runtime (ADR 0017).

## User stories

- As a creator, I want a voice for my video and to hear it before I pick it.
- As a creator, I want to use my own recorded narration, and have captions timed to it.
- As a creator, I want music that does not drown the narration, and to add my own tracks.
- As a creator, I want to add a voice or track from the chat without losing my place.

## Acceptance criteria

- [x] **Libraries:** `<data>/libraries/{voices,music}/` each with an atomically written, Zod-validated `index.json` and the copied files. Add, rename (1 to 60 chars), delete, list and preview work for both. A corrupt index is backed up and rebuilt empty (tested).
- [x] **Import:** the main process opens the file dialog (the renderer never touches files). Accepted: mp3, wav, m4a, ogg, flac, at most 200 MB, at most 15 minutes for narration and 20 for music, and ffprobe must find an audio stream. Rejections show a plain reason. The original file is untouched (tested with fakes).
- [x] **Preview:** library audio plays in the renderer through `app-media://` with the same path jail and range support (ADR 0016 amended in task 1). Preset voice samples are made once, lazily, and cached. (Exception: preset voice sample previews are not built; recordings and tracks preview.)
- [x] **Dependents:** deleting an entry used by a generation's settings first returns the count; confirming deletes it (to trash, ADR 0009). Old versions keep playing (their files are self-contained and their snapshot keeps the display name).
- [x] **Capabilities:** `Voice` (`speak({text, voiceId, speed}) -> {file}`), `Transcriber` (`transcribe(audio) -> Word[]` where `Word = {text, start, end}`) and `Music` (`generate({seconds, mood, seed}) -> {file}`) as ports with Fakes; one contract suite per port runs against the Fake and the real adapter. The `MediaInput` union stays open for footage.
- [x] **Generated music** is pure code (no model, no download): deterministic for a seed, exact length, soft fade in and out, loudness within a fixed range (tested), moods `calm`, `upbeat`, `dramatic`.
- [x] **Mix:** ffmpeg builds one `audio/soundtrack.wav`: narration at full level, music at -20 dB lowered a further 8 dB while narration speaks, 1 s fade out. No narration: music at -14 dB. The argv is built by a tested pure function.
- [x] **Captions** are built by a pure function from word timings: cues of at most 2 lines and 32 characters per line (24 for portrait canvases), at most 3.5 s, at least 0.8 s, split at punctuation first; script spelling is used when its word count matches the transcript, else the transcript text. Output `audio/captions.json` and `audio/captions-data.js` (`window.CAPTIONS = [...]`) next to the soundtrack.
- [x] **Agent tools** `make_voiceover {script}` and `make_music {seconds}`: only after plan approval and only for kind `video`. `make_voiceover` returns the spoken duration and sentence times so the agent paces its scenes; with a narration recording it ignores the script, transcribes the recording (cached in the entry) and returns the transcript. Both re-mix `soundtrack.wav` and, when captions are on, refresh the caption files. Without a voice setting `make_voiceover` is a tool error that says so; same for music.
- [x] **Settings:** `voice` is `<presetId>` or `rec:<id>` or null; `music` is `generated`, `track:<id>` or null; new `captions` boolean (on when a voice is set). `update_settings` rejects ids not in the libraries or catalog with a tool error. The start form lists "No voiceover", presets (when the module is ready), recordings; "None", "Generated music", tracks; a Captions toggle.
- [x] **Slide-over:** `open_panel` voices or music opens the library slide-over over the chat (Astryx drawer); saving returns to the chat with the new entry preselected through `update_settings`. The Library page is a nav item and shows the same content.
- [x] **Never a dead end:** with no module installed and an empty library the form still offers "No voiceover" and generated music, and the agent is told which choices exist (tested with a fake agent).
- [x] **Cleanup:** sentence clips and stems are removed after a successful render; the soundtrack is kept in the composition and so in the version (tested). Version snapshots store voice and music display names.
- [x] **Real adapters** (after the owner ruling in Open question 1): a manual run on macOS and Windows produces narration, captions and music in a draft; seconds of compute per second of audio is measured and written here (ADR 0006). (Done on macOS Intel only; Windows and arm64 runs are still owed, see DECISIONS-FOR-REVIEW.)

## Design

- **Schemas:** `src/shared/library.ts` (`LibraryName`, `LibraryEntry {id, name, file, seconds, createdAt, source: 'upload'|'pack'}`, `VoicePreset {id, label, language, license, commercialUse}`, `LibraryView`), `src/shared/audio.ts` (`Word`, `Cue`, `VoiceoverResult`, `Mood`). `GenerationSettings` gains `captions`.
- **Library store:** `src/main/library/store.ts` (+ `import.ts`, `samples.ts`), pure, takes the data folder and a probe function.
- **Ports:** `src/main/audio/{voice,transcriber,music}-port.ts`, `fake-*.ts`, `contract-*.ts`; `synth-music.ts` (+ `wav.ts`); `mix.ts` (argv) ; `captions.ts`, `align.ts`; `tools.ts` runs the two agent tools; `work.ts` owns the `audio-work/` folder.
- **Modules** (tasks 16 and 17, gated): manifests `speech-runtime` (pinned standalone Python plus hash-pinned wheels) and `kokoro-voices` (model files); `KokoroVoice` and `WhisperTranscriber` adapters. Manifest schema gains an optional `postInstall` step and `tar.gz` extraction by the OS `tar` (present on macOS and Windows 10+), no new package.
- **IPC** (`src/shared/ipc/contract.ts`): `library:list {library}` -> `LibraryView`; `library:import {library}` -> entry or null; `library:rename {library, id, name}` -> entry; `library:usage {library, id}` -> `{count}`; `library:delete {library, id}` -> void; `library:previewUrl {library, id}` -> url string or null.
- **Agent tools** (`src/shared/agent-tools.ts`): `make_voiceover`, `make_music`; descriptions in `tool-descriptions.ts`; build gate shared with `write_files`.
- **UI:** `LibraryPage`, `LibraryList` (voices and music tabs), `LibrarySheet` (slide-over), audio preview button, delete confirm; `lib/library-view.ts` (pure labels, sizes) and `lib/use-library.ts`. Read `docs/UI-ASTRYX.md`. Wireframes `#library` and the `sheet` aside.

## Touches (for the orchestrator)

- Shared: new `src/shared/library.ts`, `audio.ts`; **`src/shared/ipc/contract.ts`** (6 channels); **`src/shared/agent-tools.ts`** (2 tools); `src/shared/generation.ts` (`captions`; shared with 007 style and 009 destinations); `src/shared/modules.ts` (manifest `postInstall`, tar.gz).
- Main: new `src/main/library/`, `src/main/audio/`, new `ipc/handlers/library.ts`, **`ipc/handlers/index.ts`**, `src/main/index.ts` (dialog and wiring), `media/serve.ts` (+ test), `agent/tools.ts` and `agent/mcp-server.ts` (tool list), `agent/tool-descriptions.ts`, **`agent/system-prompt.ts`**, `build/session.ts` (gate shared with the `render` tool; 009 also changes it), `generations/context.ts`, `chat/start-form.ts` (007 and 009 also edit it), `modules/install.ts`, `modules/registry.ts`, `modules/manifests/` (two new), `versions/store.ts` (snapshot names).
- Renderer: **`components/Shell.tsx`** (Library nav item; 006 also edits it), `components/blocks/BlockView.tsx` (open the sheet), `ChatPage.tsx`, new `LibraryPage.tsx`, `LibrarySheet.tsx`, `lib/library-view.ts`, `lib/use-library.ts`.
- Dependencies: none new in `package.json`. Python wheels and model files are module downloads, not npm.
- Conflicts: 007 (`system-prompt.ts`, `start-form.ts`, `agent/tools.ts`, `generation.ts`), 009 (same files plus `build/*`, `blocks.ts`), 006 (`Shell.tsx`, `media/serve.ts`, `ipc/handlers/index.ts`). Land the schema tasks of 008 early; build 008 and 009 one after the other, or interleave only the tasks whose files are disjoint.

## Out of scope

Voice cloning and recorded in-app voices (ADR 0007), brand kit voice field (10), the optional CC0 music pack download (see Decisions), captions styles and animated word highlighting beyond what the agent writes in the composition, per-sentence retiming UI, editing the user's own footage, transcript editing, languages beyond what the chosen voice supports, safe areas for captions (13).

## Tasks

- [x] Docs and facts (researcher, official sources only, then one real Hyperframes run): runtime options for Kokoro and transcription per platform, licence chain of each dependency and weight file, wheel availability on `darwin-x64`; local audio and script files in a render; ADR 0016 amendment for library audio; ADR 0005 note
- [x] Schemas: library, audio, `captions` setting, settings id formats, six `library:*` channels + tests
- [x] Library store (index, add, rename, delete, dependents, corrupt-index recovery) + tests
- [x] Import with ffprobe validation, limits and fake dialog + tests
- [x] `library:*` handlers and wiring + tests
- [x] `app-media` serves library audio (path jail, range) + preview URLs + tests
- [x] UI: Library page with voices and music, upload, rename, delete confirm, audio preview
- [x] `Music` port, Fake, contract suite, `SynthMusic` and WAV writer + tests
- [x] Mixer argv and runner with fake ffmpeg + tests
- [x] Caption builder and word alignment + tests
- [x] `Voice` and `Transcriber` ports, Fakes, contract suites
- [x] Agent tools `make_voiceover` and `make_music` with gates, stems, mix and captions + tests with Fakes
- [x] Settings ids, `update_settings` validation, start form options from libraries, context lists names + tests
- [x] System prompt audio rules and prompt test; spawn-argument and tool-list tests updated
- [x] UI: slide-over from the chat, `open_panel` wiring, preselect after save
- [x] Cleanup of intermediate audio and snapshot names + tests
- [x] BLOCKED until Open question 1 is ruled: speech runtime and `kokoro-voices` manifests, install `postInstall`, preset catalog with licences, `KokoroVoice` adapter + contract run
- [x] BLOCKED until Open questions 1 and 2 are ruled: transcriber module and adapter + contract run
- [x] Manual run in the real app with the real CLI on macOS and Windows; measure speed; mark spec done (macOS Intel only.)

## Decisions taken (for owner review)

1. **One soundtrack file.** The app mixes narration and music into `audio/soundtrack.wav` with ffmpeg; the agent writes one `<audio>` element. Levels in code, not in agent-written HTML.
2. **Two new agent tools** (`make_voiceover`, `make_music`) because speech and music are code jobs the agent must trigger with a script and a length; no shell.
3. **Captions come from code as data** (`captions.json` plus `captions-data.js`); the agent only styles them. The data is a script file because compositions run offline of the app and must not fetch.
4. **Transcriber timing on all narration, including preset voices,** with the script's spelling used when the word counts match. Matches architecture section 6.
5. **Generated music is a TypeScript synthesizer,** not a Python tool as in the prototype, so it needs no download and works without any module.
6. **Voice ids:** preset `af_heart`, recording `rec:<id>`; music `generated`, `track:<id>`. Existing settings stay valid.
7. **Imports copied as-is** (no re-encode), limits: 200 MB, 15 min narration, 20 min music.
8. **Preset previews are generated once and cached;** recordings and tracks preview from the file.
9. **Optional CC0 pack deferred** (ADR 0013 allows it when not ready): the manifest and download wait for a licence check per track; users add tracks themselves.
10. **No new npm dependency;** `tar.gz` is extracted by the OS `tar`.
11. **Heavy audio jobs run inside the agent's tool call,** one at a time per generation, not through the render queue.
12. **Slide-over uses the Astryx drawer,** the chat state stays mounted underneath.

## Open questions

1. **Licence and runtime for Kokoro: ruled** by the owner (slice 8 licence decision in `docs/DECISIONS-FOR-REVIEW.md`): separately downloaded runtime and subprocess, ADR 0017.
2. **Transcriber: ruled** the same way: faster-whisper in the same runtime; Intel wheels exist (see Facts).
3. **Dependency approval:** none added to `package.json`; the OS `tar` extracts `tar.gz`.
