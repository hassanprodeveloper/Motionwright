# 0017. The speech runtime is a separate, downloaded program

Status: Accepted · Date: 2026-12-09 · Amends 0005, applies the pattern of 0015

## Context

Preset narration uses Kokoro-82M (weights Apache-2.0). The reference runtime, `kokoro-onnx` (MIT), turns text into phonemes through `phonemizer` (GPL-3.0) and `espeakng-loader`, which ships the eSpeak NG library and data (GPL-3.0-or-later). ADR 0005 forbids bundling or linking GPL code. ADR 0015 allowed one narrow exception for ffmpeg: a pinned program that the user downloads and that runs as a separate process. The owner ruled (slice 8 licence decision) that the same pattern covers the speech runtime.

Captions need word times. `faster-whisper` (MIT) with `ctranslate2` (MIT) runs on the same Python runtime. Wheels for `darwin-x64`, `darwin-arm64` and `win32-x64` were checked on PyPI on 2026-12-09, including the Intel Mac this was built on. The Whisper small.en weights are MIT (OpenAI Whisper, converted by Systran).

## Decision

- Motionwright does **not** ship, bundle, link or import any of this. At the user's request (Setup page) the app downloads a pinned standalone CPython (`python-build-standalone`, PSF-style licence), then hash-pinned wheels, then the model files, into the tools folder. This is the user's download, not our redistribution.
- The app talks to the runtime only by starting it as a **subprocess** (`python speech.py <command>`), with JSON on stdin and stdout and audio written to files. Our `speech.py` is our own code, under the app's licence (Apache-2.0, ADR 0019; earlier wording said MIT, amended 2026-12-09) that only imports the downloaded packages inside that separate process. No GPL object code runs in the Electron process.
- `espeak-ng` (through `espeakng-loader`) and `phonemizer` are **separate downloaded GPL programs/libraries** in that runtime. The manifest records each licence, exact version and SHA-256 per platform. Setup shows the licence and source link, as for ffmpeg.
- Every wheel is installed with `pip install --no-index --no-deps` from files whose SHA-256 we verified, so pip resolves nothing and fetches nothing at install time.
- Module split (ADR 0003): `speech-runtime` (Python and wheels), `kokoro-voices` (model and voice files), `whisper-small-en` (transcription model). Voice needs the first two, transcription the first and the third.
- If transcription is unavailable on a machine, captions for generated narration use the narration's own timing (see spec 008). Recordings then cannot be captioned and the UI says so.

## Consequences

- Preset narration and transcription work on all three supported machines with one runtime download (roughly 0.6 GB with models, measured in the spec).
- We depend on PyPI, GitHub and Hugging Face hosts. Pinned hashes catch a changed file but not a removed one.
- Bundling the runtime in an installer is **not** covered; it would be redistribution of GPL code and needs its own decision.
- The final licensing audit (slice 18) re-checks this ADR with legal advice, and `NOTICE` credits espeak-ng, phonemizer, Kokoro, Whisper and the Python build.
