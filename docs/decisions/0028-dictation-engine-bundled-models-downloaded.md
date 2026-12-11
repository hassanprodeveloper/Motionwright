# 0028. Dictation: transcribe-cpp is bundled, speech models are downloaded

Status: Accepted · Date: 2026-12-11 · Applies 0005, contrasts with 0017

## Context

Spec 060 ports Orca's voice dictation (github.com/stablyai/orca, MIT, © 2026 Lovecast Inc.). Orca bundles the speech engine and downloads every model on request. The engine is transcribe-cpp 0.4.1 (MIT): a C/C++ library on ggml with Node bindings over koffi (MIT) and one prebuilt native package per platform (`@transcribe-cpp/darwin-arm64-metal`, `darwin-x64-cpu`, `win32-x64-cpu-vulkan`). Checked on npm on 2026-12-11. It loads and transcribes inside Electron 45's Node on an Intel Mac (spike: Whisper Tiny, 5.1 s of speech in under 1 s on the CPU).

ADR 0017 made narration's runtime a separate downloaded Python program because it pulls in GPL code (espeak-ng, phonemizer). Nothing in the dictation engine is GPL.

## Decision

- transcribe-cpp, koffi and this platform's native package ship inside the app as pinned dependencies (exact version 0.4.1, the version the pinned GGUF files target). They are unpacked from `app.asar` and loaded only in a dedicated Electron `utilityProcess`, so a native crash or GPU hang cannot take down the app.
- No model ships. Each model is a module the user downloads from Settings > Voice: GGUF files from `handy-computer` on Hugging Face, pinned by revision and SHA-256, the same files Orca pins. Silero VAD v6.2 (MIT) downloads in the background after the first model.
- Model licences, shown in the model table: Parakeet TDT v2/v3 CC-BY-4.0 (attribution in `NOTICE`), Whisper MIT/Apache-2.0, Silero MIT, Parakeet Unified EN under the NVIDIA Open Model License, SenseVoice under the FunASR Model License, Nemotron 3.5 under OpenMDW-1.1. These are user downloads, not our redistribution; the slice-18 licence audit re-checks the last three and can hide them with a catalog flag.
- Files adapted from Orca keep a header line naming their Orca source; `NOTICE` carries Orca's MIT notice, transcribe.cpp's and koffi's.
- Cloud transcription (OpenAI or an OpenAI-compatible server) is opt-in; its key is kept with Electron `safeStorage` and never returned to the renderer.

## Consequences

- The installer grows by the native library: about 9 MB on macOS arm64 and 56 MB on Windows x64 (npm unpacked sizes). Windows packaging needs the MSVC runtime ≥ 14.40 beside `transcribe.dll`, as Orca's `config/packaged-transcribe-cpp.cjs` does.
- Intel Macs run on the CPU (the x64 package has no GPU backend), so the default suggestion stays the fast model.
- Upgrading transcribe-cpp means re-pinning the GGUF files Orca (or handy-computer) pins for that version.
