---
id: 038
title: Voice samples (voice pack, playable cards, voiceover in the chosen voice, own voices)
status: draft # draft | approved | in-progress | done
---

## Goal

The user picks one of 70 sample voices (or one they added) and the video's voiceover is spoken in that voice. Cards are playable. Samples are NOT bundled: Setup downloads a **voice pack** from a public GitHub Release, or the user imports it from a file, or skips it and uses only their own voices. No developer tools needed (no GitHub account, Node, Python or terminal).

In the UI this is "choose a voice". Internally the engine speaks the script using the sample as a reference (voice cloning); the UI never says "cloning" except in the rights confirmation for the user's own voices.

## Prior art

- `docs/research/038-voice-cloning.md` (engines, licences). Spike on this Intel i9 (2026-12-09): **Chatterbox** (MIT code and weights, public, no login) cloned `Zephyr.wav`: 4.8 s of audio in 68.7 s, median F0 207 Hz against 229 Hz. Pocket TTS rejected (gated weights, needs HF login).
- Owner's earlier video (`/Users/hassanprodeveloper/Projects/testing-video/kine-promo/HANDOFF-VOICE-AND-VIDEO.md`) used Coqui XTTS-v2 (CPML, non-commercial, ~2 min per line): not used, licence conflicts with ADR 0005 and 0019. Its useful lessons are adopted below (short lines, several takes, post-processing, honest limits).
- Download pattern: ADR 0013 (music pack), ADR 0015 and 0017 (downloaded modules, hash-pinned manifests).

## Decisions (owner, 2026-12-09)

- Engine: Chatterbox, as a downloaded module. No bundled weights, no cloud TTS.
- Repo goes public; the voice pack is a zip attached to a GitHub Release, fetched over plain HTTPS.
- The old Kokoro preset voices are removed from every picker (they are not playable).
- Still owed by the owner: (a) confirmation that we may publish the 70 samples publicly (names match Google Gemini TTS voices), (b) a new ADR amending 0007 and 0013 (voice upload and cloning allowed, with a rights confirmation).

## Acceptance criteria

- [ ] **Voice pack module:** manifest with URL, size, SHA-256 and licence; Setup shows a "Voice pack" card with Download, "Import from a file" and "Skip, use my own voices"; progress, cancel, retry; shown in Storage with remove and re-download; works with no developer tools installed.
- [ ] Picker (generation form, brand kit, drawer) lists the 70 voices with name, gender, style and use case (from `assets/voices/details.md`), searchable and filterable, plus "No voiceover" and the user's own voices. Before the pack is installed, cards say "Voice pack not installed" with an install button.
- [ ] Every voice card has play and pause; one plays at a time; same card in the Library Voices tab and the picker.
- [ ] Old Kokoro preset voices are gone from every picker; brand kits and generations that stored one open with "Voice no longer available" and a one-click replacement.
- [ ] **Voice engine module** (Chatterbox, pinned Python stack and weights, hash-verified, ADR 0017 pattern) installs from Setup with its size shown first; if missing, the picker still plays samples and "Make voiceover" says to install it.
- [ ] `make_voiceover` speaks each script line with the chosen sample as reference; several takes per line are generated and the best passes automatic checks (no cut-off, no repeated words, sensible length for the text, no clipping); each line is post-processed (trim silence, level) and placed with deliberate gaps; sentence times and captions stay as in 021.
- [ ] Generation shows real progress per line and can be cancelled; the UI warns that voiceover can take minutes on older computers.
- [ ] **Own voices:** "Add voice" accepts wav, mp3 or m4a (10 to 30 s), asks "I have the right to use this voice", copies the file into the app folder, lets the user rename and delete, and the voice is selectable in the brand kit and generation form. Deleting a voice in use warns and falls back as in 026.
- [ ] Every output carries the engine's watermark; the About text says so.
- [ ] `pnpm check` green; real-engine test behind `MW_REAL_SPEECH=1`; a human listening test is recorded in this spec.

## Design

- **Shared:** `src/shared/voice-samples.ts` (Zod `VoiceSample` generated from `details.md`); `VoiceSetting` in `library.ts` becomes `sample | upload` (no `preset`).
- **Modules:** `voice-pack` (zip, manifest, import from file) and `voice-engine` (Python 3.11 plus pinned wheels `torch 2.2.2` on Intel Mac, newer builds elsewhere, `chatterbox-tts` 0.1.7, weights) under `src/main/modules/manifests/`.
- **Main:** `audio/clone-port.ts` port with a contract suite (like `contract-speech.ts`), a Chatterbox adapter running a subprocess with JSON on stdin and stdout (ADR 0017), `audio/takes.ts` (take selection checks), `audio/post.ts` (ffmpeg trim, level, gaps). `app-media` protocol (ADR 0016) serves samples for playback.
- **IPC (contract.ts first):** `voices:list`, `voices:add-upload`, `voices:rename`, `voices:delete`, module install channels reuse the existing module service.
- **UI:** shared `VoiceCard` with play button; `VoicePackSetupCard`; `AddVoiceDialog` in a slide-over (ADR 0011).
- **Script writing:** the agent prompt tells it to write spoken-style lines (contractions, varied length, punctuation as intonation, numbers as words, one or two short sentences per line), as in the handoff.

## Out of scope

Recording in-app, per-line emotion override, languages other than English, cloud TTS, XTTS, an engine switch.

## Tasks (vertical slices, finish one before the next)

1. **Slice A: voice pack and playable cards.** Manifest, download and import, Setup card, Storage entry, `VoiceCard` and picker in Library and form; remove presets and migrate old settings. Publishing the zip needs the public repo.
2. **Slice B: voice engine and voiceover.** Engine module, port, adapter, takes, post-processing, progress and cancel, agent prompt, real test.
3. **Slice C: own voices.** Add, rename, delete, rights confirmation, brand kit selection.
4. **Slice D: docs.** New ADR superseding 0007 and 0013, GLOSSARY, README index, NOTICE entry for Chatterbox (MIT) and the pack.

## Open questions

- Which Apple silicon and Windows stacks does Chatterbox need (untested)? Add to slice B's verification.
- Is a short transcript per sample needed? Not for Chatterbox (reference audio only).

## Spike log (kept for history)

- Pocket TTS 4.0.1 runs on this machine, but its cloning weights are gated on Hugging Face: rejected.
- Chatterbox: working Intel Mac stack `torch==2.2.2`, `torchaudio==2.2.2`, `numpy<2`, `transformers==4.46.3`, `tokenizers<0.21`, `numba==0.60.0`, `llvmlite==0.43.0`, `setuptools<81`, `chatterbox-tts==0.1.7 --no-deps` plus its other deps; model load 7.6 s, 68.7 s for 4.8 s of audio; Perth watermark on by default. Upstream retired it in Aug 2026, so versions are pinned.
