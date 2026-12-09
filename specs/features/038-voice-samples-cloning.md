---
id: 038
title: Voice samples, cloned voiceover, playable cards, user voice upload
status: draft # draft | approved | in-progress | done
---

## Goal

The 70 bundled voice samples (`assets/voices/<Name>.wav`) replace the current preset voices. The user picks a sample (or one they uploaded) and the voiceover is spoken **in that voice, with that delivery**. Every voice card can be played. Users can add their own voice audio, and it is selectable everywhere a voice is (generation form, library, brand kit).

## Prior art

See `docs/research/038-voice-cloning.md` (checked 2026-12-09, nothing was run or listened to). No engine meets every constraint. Candidate to test first: **Pocket TTS** (Kyutai; MIT code, CC-BY-4.0 weights, ~100M params, official Rust binaries for macOS x86/ARM and Windows, no PyTorch). Whether it copies emotion is UNVERIFIED. Fallbacks: VoxCPM2 or Qwen3-TTS 0.6B (Apache-2.0, community GGUF ports, slow on CPU, VoxCPM2 needs the sample's transcript). Out: F5-TTS (NC weights), Fish-Speech (revenue cap), Chatterbox (retired), IndexTTS2 (non-OSI licence, needs an owner ruling).

## Blocking decisions (need the owner before approval)

1. **ADR 0007/0013 reversal.** They forbid cloning and file import. A new ADR must supersede them. Proposed: upload allowed with a required "I have the right to use this voice" confirmation, stored locally, no recording-only rule. Owner decides.
2. **Licence of the 70 samples.** Names match Google TTS voices (Gemini/Chirp). Confirm we may ship them in the installer and clone from them (ADR 0005). Samples must also be **short, clean and with known transcripts** (`details.md` has none; VoxCPM2 needs them).
3. **Engine and "same emotion".** Run a listening spike (task 1) on 5 samples before committing to Pocket TTS vs a fallback. If no engine copies emotion, say so in the UI copy; do not promise it.
4. **Download vs bundle.** 70 WAVs are ~15 MB. Bundle in the app; engine weights download as a module (ADR 0017).

## Acceptance criteria

- [ ] The old preset voice list (Kokoro presets) is gone from every picker; Kokoro is no longer a voice choice. Existing brand kits and generations that stored a preset id still open and show "Voice no longer available" with a one-click pick of a replacement.
- [ ] Voice picker (generation form, brand kit, drawer) lists the 70 samples with name, gender, style and use case from `details.md`, searchable and filterable by gender and use case, plus "No voiceover" and the user's uploaded voices.
- [ ] Every voice card has a play/pause button; only one plays at a time; works in the picker and in the Library Voices tab.
- [ ] `make_voiceover` speaks the script with the selected sample as the reference; same sample gives the same voice across lines; captions alignment and sentence times stay as in 021.
- [ ] A listening spike on 5 samples records, per engine, whether delivery (pace, pitch range, energy) tracks the sample, using the 021 proxy metrics; result written into this spec.
- [ ] Voices tab: "Add voice" accepts wav, mp3, m4a (10 to 30 s, trimmed or rejected with a reason), asks for the rights confirmation, copies the file into the app folder, lets the user rename and delete it, and it is selectable in the brand kit and generation form.
- [ ] Deleting a voice used by a brand kit or generation warns and falls back as in the Library usage rules (026).
- [ ] If the speech engine module is not installed, the picker still plays samples and shows "Install voice module to generate".
- [ ] `pnpm check` green; real-engine test behind `MW_REAL_SPEECH=1`.

## Design

- **Data:** sample catalogue generated from `assets/voices/details.md` into `src/shared/voice-samples.ts` (Zod `VoiceSample`: id, label, gender, pitch, style, useCase, file). `VoiceSetting` (`library.ts`) gains `{ kind: 'sample' }`; `recording` becomes `upload` (clone reference); `preset` is removed.
- **Main:** `audio/clone-port.ts` (new adapter port, contract suite like `contract-speech.ts`), engine adapter chosen by the spike, `library` store for uploaded voices (reuse `media-store`), `app-media` protocol (ADR 0016) serves sample and upload audio for playback.
- **IPC:** `voices:list-samples`, `voices:add-upload`, `voices:rename`, `voices:delete`, existing library channels updated; all in `contract.ts` first.
- **UI:** shared `VoiceCard` with play button, used by picker and Library; `AddVoiceDialog` (slide-over, ADR 0011).

## Out of scope

Recording in-app, emotion override per line, languages other than English, watermarking (unless the chosen engine has it), a Kokoro fallback voice.

## Tasks (vertical slices, in order)

1. Spike: install candidate engine, clone 5 samples, record metrics here. Stop and report.
2. Slice A: sample catalogue + playable cards in Library and picker (no cloning yet).
3. Slice B: cloned voiceover from a selected sample end to end, remove presets, migrate old settings.
4. Slice C: upload your own voice, rights confirmation, brand kit selection.
5. ADR superseding 0007/0013; update GLOSSARY and `specs/README.md` index.

## Open questions

- Is a transcript required per sample? If yes, who writes the 70?
- Pocket TTS weights repo is gated on Hugging Face: can the module download it without a user login?

## Spike log (2026-12-09)

- Pocket TTS v4.0.1 official binary (x86_64-apple-darwin, checksum verified) runs on this Intel i9; `generate --voice <wav>` is the cloning interface.
- **Blocked:** the voice-cloning weights (`hf://kyutai/pocket-tts`) are gated. The binary fails with "accept the terms ... make sure you're logged in (`uvx hf auth login`)". Only the catalogue voices (alba, marius, ...) work without login, and those are not our samples. The separate `pocket-tts-without-voice-cloning` repo has no cloning.
- Consequence for the product: the module download (ADR 0017) cannot fetch these weights anonymously, and every end user would need a Hugging Face account. Unless Kyutai's terms allow us to re-host the weights (CC-BY-4.0 on the card says yes, the gate and prohibited-use policy need a read), Pocket TTS does not fit. No listening or speed results yet.

## Spike result 2 (2026-12-09): Chatterbox works, ungated

Found on the owner's machine: `~/.cache/huggingface/hub/models--ResembleAI--chatterbox` (3.0 GB) and `chatterbox-tts` 0.1.7 in the uv cache; this is what generated the owner's earlier cloned video. Licence MIT (code and weights), **no Hugging Face login** (public repo). Replaces Pocket TTS as the primary candidate.

- Working stack on macOS Intel (Python 3.11): `torch==2.2.2`, `torchaudio==2.2.2`, `numpy<2`, `transformers==4.46.3`, `tokenizers<0.21`, `numba==0.60.0`, `llvmlite==0.43.0`, `setuptools<81`, `chatterbox-tts==0.1.7 --no-deps` plus its other deps. `torch` 2.2.2 is the last Intel Mac wheel; newer `transformers` (5.x) and `llvmlite` have no Intel build.
- Clone of `Zephyr.wav` (2.0 s reference) saying a 22-word line: 4.8 s of audio, model load 7.6 s, generation **68.7 s** on this Intel i9 CPU (about 14x slower than real time). Median F0 207 Hz against 229 Hz in the sample (same register). Listening test still owed.
- Chatterbox embeds an imperceptible Perth watermark in every output (supports the consent story).
- Costs: ~3 GB weights + ~1 GB of Python packages as a downloaded module (ADR 0017 pattern, hash-pinned). Upstream retired it in Aug 2026, so we pin versions. Apple silicon and Windows stacks untested.
- Delivery: the `exaggeration` and `cfg_weight` knobs exist; copying the sample's emotion is a property of the reference prompt and is unmeasured beyond pitch.
