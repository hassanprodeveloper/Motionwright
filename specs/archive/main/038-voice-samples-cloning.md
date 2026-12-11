---
id: 038
title: Voice samples (voice pack, playable cards, voiceover in the chosen voice, own voices)
status: in-progress # draft | approved | in-progress | done
---

## Goal

The user picks one of 70 sample voices (or one they added) and the video's voiceover is spoken in that voice. Cards are playable. Samples are NOT bundled: Setup downloads a **voice pack** from a public GitHub Release, or the user imports it from a file, or skips it and uses only their own voices. No developer tools needed (no GitHub account, Node, Python or terminal).

In the UI this is "choose a voice". Internally the engine speaks the script using the sample as a reference (voice cloning); the UI never says "cloning" except in the rights confirmation for the user's own voices.

## Prior art

- `docs/research/038-voice-cloning.md` (engines, licences). Spike on this Intel i9 (2026-12-09): **Chatterbox** (MIT code and weights, public, no login) cloned `Zephyr.wav`: 4.8 s of audio in 68.7 s, median F0 207 Hz against 229 Hz. Pocket TTS rejected (gated weights, needs HF login).
- The owner's earlier voiceover prototype (a local handoff note kept outside this repo) used Coqui XTTS-v2 (CPML, non-commercial, ~2 min per line): not used, licence conflicts with ADR 0005 and 0019. Its useful lessons are adopted below (short lines, several takes, post-processing, honest limits).
- Download pattern: ADR 0013 (music pack), ADR 0015 and 0017 (downloaded modules, hash-pinned manifests).

## Decisions (owner, 2026-12-09)

- Engine: Chatterbox, as a downloaded module. No bundled weights, no cloud TTS.
- Repo goes public; the voice pack is a zip attached to a GitHub Release, fetched over plain HTTPS.
- The old Kokoro preset voices are removed from every picker (they are not playable).
- Still owed by the owner: confirmation that we may publish the 70 samples publicly (names match Google Gemini TTS voices; the Release already exists, see Verification). The ADR amending 0007 and 0013 is written: `docs/decisions/0021-voice-samples-and-cloned-voiceover.md`.

## Acceptance criteria

Ticked only with evidence listed in "Verification (2026-12-10)". Unticked ones say why.

- [ ] **Voice pack module:** manifest with URL, size, SHA-256 and licence; Setup shows a "Voice pack" card with Download, "Import from a file" and "Skip, use my own voices"; progress, cancel, retry; shown in Storage with remove and re-download; works with no developer tools installed. _Not verified: the manifest, import and card logic are unit-tested and the published zip matches the manifest, but the Setup and Storage flow was never run in the app and not on a machine without developer tools._
- [ ] Picker (generation form, brand kit, drawer) lists the 70 voices with name, gender, style and use case (from `assets/voices/details.md`), searchable and filterable, plus "No voiceover" and the user's own voices. Before the pack is installed, cards say "Voice pack not installed" with an install button. _Not verified: view-models and components have tests, nobody has looked at the running UI._
- [ ] Every voice card has play and pause; one plays at a time; same card in the Library Voices tab and the picker. _Not verified: hook and component tests only; no audible or visual check in the app._
- [x] Old Kokoro preset voices are gone from every picker; brand kits and generations that stored one open with "Voice no longer available" and a one-click replacement. _Tests only (a59c6aa, 952f27a), no visual check._
- [ ] **Voice engine module** (Chatterbox, pinned Python stack and weights, hash-verified, ADR 0017 pattern) installs from Setup with its size shown first; if missing, the picker still plays samples and "Make voiceover" says to install it. _Not verified: the engine folder used in the real runs was built by the resolver script, not installed through Setup. An install-through-the-app's-own-pipeline test was started and deliberately dropped by the owner's decision (2026-12-10), so the 3.5 GB install via Setup is deferred to the first manual check._
- [x] `make_voiceover` speaks each script line with the chosen sample as reference; several takes per line are generated and the best passes automatic checks (no cut-off, no repeated words, sensible length for the text, no clipping); each line is post-processed (trim silence, level) and placed with deliberate gaps; sentence times and captions stay as in 021. _Real engine runs below. Captions were not timed with the real Whisper model in these runs._
- [x] Generation shows real progress per line and can be cancelled; the UI warns that voiceover can take minutes on older computers. _Progress events are asserted in the real run and cancel is unit-tested; the chat label warns on the first event; the voice picker and the engine card carry the same line (commit 6a16c03, static-render tests only, not seen in the running app)._
- [x] **Own voices:** "Add voice" accepts wav, mp3 or m4a (5 to 30 s), asks "I have the right to use this voice", copies the file into the app folder, lets the user rename and delete, and the voice is selectable in the brand kit and generation form. Deleting a voice in use warns and falls back as in 026. _Real run for a wav file. mp3 and m4a, rename, delete warning and the pickers are covered by unit tests only. Recording in the app (ADR 0020) is not covered by this tick, see below._
- [ ] Every output carries the engine's watermark; the About text says so. _The About panel and the Add voice panel now say so (6a16c03). Not verified: no generated output was checked for the watermark (it is Chatterbox's default; the Perth wheel is pinned)._
- [x] `pnpm check` green; real-engine tests behind `MW_REAL_SPEECH=1`.
- [ ] A human listening test is recorded in this spec. _Not done: nobody has listened to the sample cards or to a cloned voiceover._

## Design

- **Shared:** `src/shared/voice-samples.ts` (Zod `VoiceSample` generated from `details.md`); `VoiceSetting` in `library.ts` becomes `sample | upload` (no `preset`).
- **Modules:** `voice-pack` (zip, manifest, import from file) and `voice-engine` (Python 3.11 plus pinned wheels `torch 2.2.2` on Intel Mac, newer builds elsewhere, `chatterbox-tts` 0.1.7, weights) under `src/main/modules/manifests/`.
- **Main:** `audio/clone-port.ts` port with a contract suite (like `contract-speech.ts`), a Chatterbox adapter running a subprocess with JSON on stdin and stdout (ADR 0017), `audio/takes.ts` (take selection checks), `audio/post.ts` (ffmpeg trim, level, gaps). `app-media` protocol (ADR 0016) serves samples for playback.
- **IPC (contract.ts first):** `voices:list`, `voices:add-upload`, `voices:rename`, `voices:delete`, module install channels reuse the existing module service.
- **UI:** shared `VoiceCard` with play button; `VoicePackSetupCard`; `AddVoiceDialog` in a slide-over (ADR 0011).
- **Script writing:** the agent prompt tells it to write spoken-style lines (contractions, varied length, punctuation as intonation, numbers as words, one or two short sentences per line), as in the handoff.

## Out of scope

Per-line emotion override, languages other than English, cloud TTS, XTTS, an engine switch.

## Tasks (vertical slices, finish one before the next)

1. **Slice A: voice pack and playable cards.** Manifest, download and import, Setup card, Storage entry, `VoiceCard` and picker in Library and form; remove presets and migrate old settings. Publishing the zip needs the public repo.
2. **Slice B: voice engine and voiceover.** Engine module, port, adapter, takes, post-processing, progress and cancel, agent prompt, real test.
3. **Slice C: own voices.** Add, rename, delete, rights confirmation, brand kit selection. Recording in the app was added here (ADR 0020).
4. **Slice D: docs.** Done: ADR 0021 (amends 0007 and 0013), GLOSSARY, `docs/VOICES.md`, README index, NOTICE entry for Chatterbox (MIT). The pack has no NOTICE entry until its provenance is confirmed.

## Open questions

- Which Apple silicon and Windows stacks does Chatterbox need? Wheels and hashes are pinned for both, but neither was run. Still open.
- Is a short transcript per sample needed? Not for Chatterbox (reference audio only).

## Spike log (kept for history)

- Pocket TTS 4.0.1 runs on this machine, but its cloning weights are gated on Hugging Face: rejected.
- Chatterbox: working Intel Mac stack `torch==2.2.2`, `torchaudio==2.2.2`, `numpy<2`, `transformers==4.46.3`, `tokenizers<0.21`, `numba==0.60.0`, `llvmlite==0.43.0`, `setuptools<81`, `chatterbox-tts==0.1.7 --no-deps` plus its other deps; model load 7.6 s, 68.7 s for 4.8 s of audio; Perth watermark on by default. Upstream retired it in Aug 2026, so versions are pinned.

## Verification (2026-12-10)

- `pnpm check` green: 2177 tests passed, 27 skipped (the real-engine ones), typecheck and lint clean.
- Real runs on this machine (Intel i9, CPU only, engine folder from the resolver script under a temp dir, static ffmpeg 6.1.1 and ffprobe 6.1.1, never the real app data):
  - `own-voice.real.test.ts` (new): `assets/voices/Kore.wav` is only 1.7 s, below the 5 s minimum, so the test plays it 4 times in a row (6.9 s) and picks that file. The real own-voice service added it with `rightsConfirmed: true` in 0.13 s (real ffprobe, real ffmpeg conversion to mono 24 kHz wav, stored 6.88 s, temp library folder). Then `speakCloned` spoke two lines in it with 2 takes each: 99.4 s wall for 2.91 s of narration (lines 0 to 1.11 s and 1.51 to 2.91 s, a 0.4 s beat between). The conversion step had no error.
  - `clone-narration.real.test.ts`, sample voice Zephyr: 85.7 s wall for 3.14 s of narration, both pieces undegraded (takes 1 and 2).
  - `tools-sample.real.test.ts`, `make_voiceover` on a sample voice end to end: passed (with a fake transcriber for captions).
- The published voice pack, `voice-pack-1.0.0.zip` on the GitHub Release, answers HTTP 200 and its size (17,980,049 bytes) and SHA-256 (`7c8278ef...75ee4`) match `voice-pack.json`.
- Not run: a listening test of any voice; the engine on Apple silicon or Windows; the engine install through Setup (3.5 GB); the voice pack flow, picker, cards, drawer, Add voice and Storage in the running app (no visual check); recording with a real microphone (ADR 0020 handler and the recorder are unit-tested only); real Whisper captions for a cloned narration; detection of the watermark in an output.
- Known limits: speech is slow on the CPU (about 30 to 35 s of compute per second of audio here, with 2 takes per line); the 70 samples' provenance is unconfirmed and the pack has no NOTICE entry; Chatterbox is retired upstream so versions are pinned; the 5 to 30 s rule means 1 to 2 s sample clips cannot be re-added as own voices; the rights confirmation is a self-declaration; the About panel does not mention the watermark; no UI warning about minutes on slow computers was found.
- Why not `done`: seven criteria above are unticked with reasons. None of them is deferred by decision, so the status stays `in-progress`.
