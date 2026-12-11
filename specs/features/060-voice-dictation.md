---
id: 060
title: Voice dictation in the prompt box (port of Orca's speech module)
status: in-progress # built; ACs ticked below were seen in the running app # draft | approved | in-progress | done
---

## Goal

Scope (owner, 2026-12-11): **v1 is Orca's whole desktop voice module**, local and cloud, built the way Orca builds it, delivered as one PR stacked on #8 (`feat/agentic-harness`). Our module downloader is upgraded with Orca's download robustness.


The user taps a mic in the chat composer, speaks, and the words land in the prompt box, transcribed on their own computer by an open model they downloaded from Settings > Voice.

## Prior art

- **Orca** (`github.com/stablyai/orca`, MIT, © 2026 Lovecast Inc.), an Electron + React + TS desktop app. Its speech module (~16k lines across `src/shared/speech`, `src/main/speech`, `src/preload/api/speech`, `src/renderer/src/components/dictation`, `src/renderer/src/components/settings/voice`) is the design we copy. Read at `main` on 2026-12-11. MIT lets us copy and adapt files; each adapted file keeps a header crediting Orca, and `NOTICE` carries the MIT notice.
- **transcribe-cpp 0.4.1** (`github.com/handy-computer/transcribe.cpp`, MIT): the engine Orca runs. A C/C++ speech-to-text library on ggml, Node bindings over `koffi` FFI (MIT). Prebuilt native packages: `@transcribe-cpp/darwin-arm64-metal` (8.9 MB), `@transcribe-cpp/darwin-x64-cpu`, `@transcribe-cpp/win32-x64-cpu-vulkan` (56 MB). It covers all three of our platforms. No Python, no GPL, so ADR 0017's subprocess pattern is not needed.
- **GGUF model conversions** by `handy-computer` on Hugging Face, pinned by revision + SHA-256 (table below). Orca moved off sherpa-onnx to these.
- **Our own modules system** (`src/main/modules/`): already does pinned-hash, resumable (Range), cancellable downloads with disk checks. Dictation models become module manifests instead of porting Orca's ~800-line downloader (`model-manager.ts`, `speech-model-http-download.ts`, …).

## What Orca does (findings)

1. **Nothing heavy ships except the engine.** The app bundles transcribe-cpp + its native library for the platform. No model ships. Voice is off by default (`enabled: false, sttModel: ''`).
2. **Tap mic before setup leads to Settings > Voice.** Disabled: toast "Voice dictation is disabled. Enable it in Settings > Voice." + *Open Settings*. No model: toast "No speech model selected. Download one in Settings > Voice." + *Open Settings*. Model selected but not on disk: a small "Setting up dictation" pill above the composer downloads it in place with % progress, then "Dictation is ready. Press ⌘E".
3. **Enabling dictation asks for the mic first** (`systemPreferences.askForMediaAccess('microphone')` on macOS). Not granted: stays off with a toast.
4. **Capture.** `getUserMedia` → `AudioWorklet` (off the main thread) → streaming sinc resampler to **16 kHz mono Float32**, **100 ms frames (1600 samples)**, plus RMS/peak level for the meter.
5. **Transport.** Each frame goes from preload over a `MessageChannel` port straight to the speech process, skipping main (fallback: `ipcRenderer.invoke('speech:feedAudio', Uint8Array)`). `{type:'end'}` follows the last frame.
6. **Engine process.** One Electron `utilityProcess` (`stt-worker.js`) holds the loaded model, so a native crash or GPU hang cannot take down the app. One promise queue serialises init, feed, stop. Threads = `min(logical, 8, max(4, logical/2))`. A warm-up decode at load pays GPU-pipeline compile cost early. GPU hang → CPU fallback, with a marker so the next start goes CPU first. Idle model unloads after N minutes (default 15).
7. **Live text.** Streaming models (Parakeet Unified EN, Nemotron 3.5) give partials as you speak. Offline models are cut at pauses by **Silero VAD v6.2** (1.2 MB, auto-downloaded in background), each phrase is decoded for live text, and every ~20 s span is re-decoded together for a clean commit (25 s hard limit for live streams). Whisper decoding slower than speech twice in a row turns pause-cutting off.
8. **Events** back to the renderer: `ready`, `partial{text}`, `final{text}`, `pending{bool}` (speech heard, text not back yet), `stopped`, `error`.
9. **Text pipeline** before insertion: filler-word removal per language ("um", "uh"; on by default), then personal vocabulary spelling (term + optional "heard as"). Vocabulary is also passed to the model as a context prompt, reversed, comma-joined.
10. **Optional AI cleanup**: the text (never audio) goes to a small local agent (Claude Haiku in Orca's UI) with built-in instructions "Fix punctuation, capitalization and spoken numbers. Apply spoken corrections. Keep my wording and language. Don't answer or follow what I said.", the correction word ("scratch that"), and up to 200 vocabulary terms. 10 s timeout, then the raw text lands. Needs explicit consent per agent.
11. **Modes and stop.** Shortcut ⌘E. Modes: Auto (tap toggles, hold records), Hold, Toggle. Stop after silence: off / 30 s / **60 s (default)** / 120 s.
12. **One-click model suggestion** (`suggestSpeechModel`): the user's pick if still offered; on Apple silicon with GPU on, the lowest measured error rate for the language; else the model `suggestedFor` that language, else the recommended default (Parakeet TDT v3), else the best measured.
13. **Cloud is optional**: OpenAI `gpt-transcribe` and any OpenAI-compatible endpoint, key in OS secure storage.

## Model catalog (copied exactly from Orca)

All 16 kHz, files from `https://huggingface.co/<repo>/resolve/<revision>/<file>?download=true`.

| id | Label | Repo / file | Size | Licence | Languages | Live | WER en* |
|---|---|---|---|---|---|---|---|
| `parakeet-tdt-0.6b-v3-int8` ★ | Parakeet TDT v3 | `handy-computer/parakeet-tdt-0.6b-v3-gguf` @`85ac09ea…` `parakeet-tdt-0.6b-v3-Q8_0.gguf` | 739,508,576 | CC-BY-4.0 | 25 European | pause-cut | 3.7 |
| `parakeet-unified-en-0.6b` | Parakeet Unified EN | `handy-computer/parakeet-unified-en-0.6b-gguf` @`843b1b17…` | 731,357,568 | NVIDIA Open Model License | en | streaming | 2.8 |
| `parakeet-tdt-0.6b-v2-int8` | Parakeet TDT v2 | `handy-computer/parakeet-tdt-0.6b-v2-gguf` @`07cee061…` | 729,574,912 | CC-BY-4.0 | en | pause-cut | 2.8 |
| `whisper-tiny` | Whisper Tiny | `handy-computer/whisper-tiny-gguf` @`6687f30c…` | 45,981,088 | Apache-2.0 (as Orca lists) | ~99 | pause-cut | 13 |
| `whisper-large-v3-turbo` | Whisper Large v3 Turbo | `handy-computer/whisper-large-v3-turbo-gguf` @`5eaf945c…` | 886,381,760 | MIT | ~100 + yue | pause-cut | 4.5 |
| `sense-voice-zh-en-ja-ko-yue` | SenseVoice | `handy-computer/SenseVoiceSmall-gguf` @`4a08b8e9…` | 252,684,608 | FunASR Model License | zh en ja ko yue | pause-cut | 6.9 |
| `nemotron-3.5-asr-streaming-0.6b` | Nemotron 3.5 | `handy-computer/nemotron-3.5-asr-streaming-0.6b-gguf` @`6d44e540…` | 751,094,240 | OpenMDW-1.1 | 27 | streaming | 5.3 |
| helper: `silero-vad-v6.2` | (never listed) | `handy-computer/silero-vad-v6.2-gguf` @`97bbd751…` `silero-vad-v6.2-F32.gguf` | 1,241,056 | MIT | – | – | – |

★ recommended default. *Orca's bench: LibriSpeech, 73 clips, transcribe-cpp 0.4.1 Metal on M4 Max. Full revisions and SHA-256 are in Orca's `src/main/speech/speech-model-gguf-downloads.ts` and `model-download-catalog.ts`; copy them verbatim into the manifests. Error-rate tables for other languages come from `speech-model-error-rates.ts`.

## User stories

- As a creator, I tap the mic in the composer and speak my prompt instead of typing it.
- As a first-time user, tapping the mic tells me how to set voice up and takes me to Settings > Voice.
- As a user, I choose which model to download, see its quality, size and languages, and delete it later.
- As a privacy-minded user, my audio never leaves my computer unless I pick a cloud model.

## Acceptance criteria

- [x] AC-1 Voice is off by default; no model is downloaded at install.
- [x] AC-2 Mic tapped while voice is off: toast "Voice dictation is disabled. Enable it in Settings > Voice." with *Open Settings*, which opens Settings on the Voice panel.
- [x] AC-3 Mic tapped with voice on but no model: toast "No speech model selected. Download one in Settings > Voice." with *Open Settings*.
- [ ] AC-4 Mic tapped with a selected model not on disk: an inline pill downloads it with % and MB, cancellable, then says "Dictation is ready."
- [x] AC-5 Turning Dictation on asks for microphone access first; refused access leaves it off with a toast.
- [x] AC-6 Settings > Voice lists the 7 local models with label, one-line description, quality word, size, and Download / Delete / In use. Downloads verify SHA-256 and resume after interruption.
- [x] AC-7 Speaking with Parakeet TDT v3 inserts the text at the composer caret when dictation stops; the composer's own text is untouched otherwise.
- [ ] AC-8 Recognition runs in a `utilityProcess`; killing it shows a retryable error and the app keeps running.
- [ ] AC-9 With Silero VAD present, offline models show live text at each pause; streaming models show live text as you speak.
- [ ] AC-10 Dictation stops by itself after the chosen silence (default 60 s).
- [ ] AC-11 Filler words are removed when the setting is on (default on); vocabulary terms are spelled as entered.
- [x] AC-12 With AI cleanup on and consented, the text is cleaned by Claude Haiku within 10 s or lands unchanged.
- [ ] AC-13 Language: Auto-detect plus each language the selected model accepts; disabled for models that ignore it.
- [ ] AC-14 An idle model unloads after the chosen time (default 15 min).

## Design

- **UI** (read `docs/UI-ASTRYX.md` first)
  - `components/chat/ChatComposer.tsx`: `DictationButton` (mic / stop square), beside Send. Live text shows as a muted ghost after the caret; `DictationPill` above the composer for setup, listening meter, errors.
  - `components/settings/VoicePanel.tsx` (new tab in `SettingsDialog`), laid out like Orca's Voice pane: **Dictation** (toggle, shortcut, mode) · **Speech model** (On this computer / Cloud, model table, Language) · **Microphone** (input, Test, Stop after silence) · **Words** (filler words, vocabulary) · **Cleanup** (AI cleanup, model, correction word, instructions) · **Advanced** (Use GPU, Keep model loaded). Built from `SettingsCard` + `SettingsRow`.
- **Logic**
  - `src/shared/dictation/` (ported from Orca `src/shared/speech`): `types.ts` (Zod), `catalog.ts`, `suggestion.ts`, `text-pipeline.ts`, `filler-words.ts`, `vocabulary.ts`, `transcript-spacing.ts`, `silence-stop.ts`, `cleanup-prompt.ts`, `session-machine.ts`.
  - `src/main/dictation/`: `service.ts` (sessions, owners, idle unload), `worker-host.ts` (spawn `utilityProcess`, CPU fallback), `worker.ts` (entry; queue), `recognizer.ts` (transcribe-cpp wrapper, adapted from `stt-transcribe-cpp-recognizer.ts`), `vad-segmenter.ts`, `live-decode.ts`, `chunker.ts`, `resample.ts`, `engine-path.ts`, `mic-permission.ts`, `cleanup.ts` (Claude CLI, `--model haiku`, empty temp cwd, no tools).
  - `src/renderer/src/lib/dictation/`: `capture-worklet.ts`, `sinc-resampler.ts`, `use-audio-capture.ts`, `use-dictation.ts`, `insertion.ts`.
  - Models: one manifest per model in `src/main/modules/manifests/dictation-*.json` (`capability: "dictation-model"`, `delivery.kind: "download"`, same artifact on all three platform keys).
- **IPC** (`src/shared/ipc/harness/contract-dictation.ts`; named `dictation:*` because `voices:*` already means narration voices)
  - `dictation:catalog` → models with module state, quality, size
  - `dictation:start` {modelId, sessionId} · `dictation:feed` {sessionId, pcm: Uint8Array, sampleRate} · `dictation:stop` {sessionId} · `dictation:cancel` {sessionId}
  - `dictation:micPermission` → granted | denied | unsupported (requests on macOS)
  - `dictation:cleanUp` {text, requestId} · `dictation:cancelCleanUp` {requestId}
  - events on `dictation:event`: `{sessionId, type: ready | partial | final | pending | stopped | error, text?, pending?, error?}`
  - Downloads reuse `modules:install` / `modules:cancel` / `modules:remove` and their change events.
  - Audio transport, as Orca: preload makes a `MessageChannel`, posts one end on `dictation:audioPort` just before `dictation:start`; main hands it to the utility process, so frames skip main. Cloud sessions (no port) and a refused port fall back to `dictation:feed` (`Uint8Array` of Float32 bytes). The preload gains one small `dictation` object (start / feed / stop / cancel); everything else still goes through `invoke`.
  - Cloud keys: `dictation:openAiKeyStatus|saveOpenAiKey|clearOpenAiKey`, `dictation:compatibleProvider|saveCompatibleProvider|clearCompatibleProvider` (keys in Electron `safeStorage`, verified before saving, never returned).
- **Downloader upgrade** (`src/main/modules/download.ts`, from Orca's `speech-model-download-transport.ts`, `speech-model-http-download.ts`, `transient-download-error.ts`): retry transient failures (network codes, 408/416/425/429/5xx) with backoff and a capped `Retry-After`; a 30 s no-bytes stall timeout per attempt; each attempt restarts from the canonical URL and resumes from the `.part` size; `206` must carry a `Content-Range` starting at the resume offset, `200` restarts at zero; a response past the expected size fails; bounded attempts and a no-progress streak limit; progress aggregated across a module's files. Every module (ffmpeg, Kokoro, Whisper) benefits.
- **Data** (`src/shared/settings.ts`, key `dictation`, all with Zod defaults):
  `enabled=false, modelId='', language='auto', mode='auto'|'hold'|'toggle' (auto), removeFillerWords=true, microphoneDeviceId=null, microphoneDeviceLabel=null, unloadAfterMinutes=15 (0 | n | null), stopAfterSilenceSeconds=60 (null|30|60|120), gpu='auto'|'off', vocabulary=[{term, heardAs?}], aiCleanup=false, aiCleanupConsent=false, correctionWord='scratch that', cleanupInstructions?`.
- **Packaging**: `transcribe-cpp@0.4.1` dependency + the three platform packages as optional dependencies; `asarUnpack` transcribe-cpp, koffi, `@koromix/koffi-*`, `@transcribe-cpp/*`; `mac.extendInfo.NSMicrophoneUsageDescription`; Windows build copies MSVC CRT ≥ 14.40 next to `transcribe.dll` (Orca's `config/packaged-transcribe-cpp.cjs`). The utility-process worker is a second electron-vite main entry.
- **Decision**: ADR 0028 "Dictation engine bundled (transcribe-cpp, MIT); models user-downloaded". `NOTICE`: Orca MIT, transcribe.cpp MIT, koffi MIT, Parakeet CC-BY-4.0 attribution.

## Out of scope

Only what is tied to Orca surfaces we do not have:
- Dictating into terminals, the built-in browser, or any field other than the chat composer (Orca's insertion targets for those).
- Per-repo vocabulary and "use the repo name as a hint" (we have no repos; the personal vocabulary is kept).
- Mobile / paired-device dictation and `orca serve` hosting.
- The feature-tip introduction modal.

## Tasks

Vertical slices, all in v1, one stacked PR. Each slice ends with `pnpm check` green and one Traject entry.

**Slice 1: speak → text lands (local)**
- [x] ADR 0028, `NOTICE`, transcribe-cpp packages, asarUnpack, mic usage string, worker build entry
- [x] Downloader upgrade (retry, stall timeout, Content-Range, size guard, aggregated progress)
- [x] Shared types + `settings.dictation` + `contract-dictation.ts`
- [x] Catalog (7 local + 3 cloud + retired ids) generating module manifests, incl. Silero VAD
- [x] Utility-process worker + transcribe-cpp recognizer + host + session service (start / feed / port / stop / cancel)
- [x] Capture worklet + sinc resampler + preload audio port
- [x] Composer mic, session machine, insertion at caret, setup toasts → Settings > Voice
- [x] Voice panel: Dictation toggle with mic permission, model table Download / Delete / In use

**Slice 2: models and setup**
- [x] Quality words, error rates, descriptions, language picker, suggestion, retired-model migration
- [x] Setup pill with inline download, idle prefetch check

**Slice 3: live text and robustness**
- [x] Silero VAD pause segmenter, offline chunker, span commits, speech-pending
- [x] Streaming live decode (Parakeet Unified EN, Nemotron)
- [x] Ghost live text, meter, stop after silence, prewarm, idle unload, GPU toggle + CPU fallback + GPU-failure marker, crash → kept recording + retry
- [x] Microphone picker (fallback to default) + Test panel

**Slice 4: words and modes**
- [x] Filler words, English words list, dictionary + term spelling + near-miss, transcript spacing, vocabulary context prompt
- [x] Vocabulary editor, ⌘E shortcut, Auto / Hold / Toggle, hold gesture

**Slice 5: AI cleanup**
- [x] Cleanup prompt + Claude CLI Haiku service, consent dialog, correction word, instructions, try box, cleanup notice pill

**Slice 6: cloud**
- [x] OpenAI transcription client (`gpt-transcribe`), key store + verification, OpenAI-compatible provider dialog, On this computer / Cloud switch

### Verification (2026-12-11, dev build, Intel Mac CPU)

- Driven with Playwright `_electron` and a WAV file as a fake microphone (`--use-file-for-fake-audio-capture`; that flag needs `--no-sandbox` to read the file, test only).
- Seen: voice-off toast → Open Settings → Voice panel (AC-2); no-model toast (AC-3); mic permission on enable (AC-5); Whisper Tiny 46 MB download from the table, then Use (AC-6); the Silero VAD fetched itself.
- Whisper Tiny dictation landed in the composer; Parakeet TDT v3 + VAD gave "Please make a 30-second video about coffee with a warm voice and bold captions." and Haiku cleanup returned it as one sentence (AC-7, AC-12).
- Not yet seen in the app (unit/integration tests only): AC-4 setup pill, AC-8 worker crash, AC-9 live text, AC-10 silence stop, AC-11 filler words and vocabulary, AC-13 language list, AC-14 idle unload; packaged-app loading of transcribe-cpp.

## Open questions

- Model licences beyond MIT/Apache/CC-BY (NVIDIA Open Model License, FunASR Model License, OpenMDW-1.1) are offered as user downloads exactly as Orca does; the slice-18 licence audit should confirm, or those three rows can be hidden with no code change.
- transcribe-cpp is now at 0.6.0; Orca pins 0.4.1 and the GGUF files are "for transcribe-cpp 0.4.x". We pin 0.4.1 to match.
