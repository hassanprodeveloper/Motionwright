# 0027. Voice samples and cloned voiceover

Status: Accepted · Date: 2026-12-10 · Amends 0007 and 0013, applies 0017 and 0018 · Spec 038

> Ported from `main` (originally ADR 0020/0021 there; renumbered because the harness uses 0020-0025). Port: spec 058.

## Context

ADR 0007 allowed preset Kokoro voices only and deferred cloning. ADR 0013 said a "voice" upload is a narration recording that is played as-is. Owner testing found the preset voices cannot be previewed and sound like reading a script. The owner supplied 70 short sample voices and asked for narration in the chosen voice, plus the ability to add or record your own. The research is in `docs/research/038-voice-cloning.md`; the spike on an Intel i9 is in spec 038.

## Decision

- **Sample voices.** The 70 samples (`assets/voices/`, described in `details.md`) are not in the installer. They are a downloadable **voice pack** (a zip, hash-pinned manifest) attached to a GitHub Release of the public repo, fetched over plain HTTPS, or imported from a file, or skipped. Where the samples come from is **not confirmed**: their names match Google Gemini TTS voices. The manifest and `THIRD-PARTY.md` flag this as "Unconfirmed: sample provenance pending owner", and publishing the Release waits for the owner's answer (PUBLIC-READINESS B2).
- **Engine.** Chatterbox (Resemble AI, code and weights MIT) speaks the script using the chosen sample as the reference voice. It is a separate downloaded module, the **voice engine**, following 0017: pinned CPython, hash-verified wheels installed with `--no-index --no-deps`, weights, and our own `chatterbox.py` run as a subprocess with JSON on stdin and stdout. Nothing of it is linked into the app.
- **Own voices.** Users may add a wav, mp3 or m4a of 5 to 30 seconds, or record one in the app (microphone: 0020). They must confirm "I have the right to use this voice". The file is converted to a mono 24 kHz wav copy, stored locally in the voice library and never uploaded. This replaces the in-app-only rule in 0007 and the "no cloning" rule in 0013. Narration recordings that play as-is remain.
- **Watermark.** Every output of the engine carries Chatterbox's inaudible Perth watermark (on by default). The About text says so. The watermark and the rights confirmation discourage misuse; they cannot prevent it, and the docs say so.
- **Presets removed.** The Kokoro preset voices are gone from every picker. Brand kits and generations that stored one open with "Voice no longer available" and a one-click replacement. The `kokoro-voices` module is still in the module registry and the speech runtime still serves captions (0017), but Kokoro is no longer offered as a voice.
- **Slow on older computers.** The engine runs on the CPU. Measured on an Intel i9: about 69 s for 4.8 s of audio in the spike. Generation shows progress per line, can be cancelled and the UI warns that voiceover can take minutes.
- **Dependencies.** `pykakasi` (GPL) is not installed (not needed for English). `soxr` (LGPL-2.1-or-later, needed by the audio libraries) is accepted as a separate downloaded wheel in the voice engine runtime, not linked into the app; its licence and source link are in the manifest and `THIRD-PARTY.md` (same reasoning as 0017).
- **Rejected engines** (details and sources in `docs/research/038-voice-cloning.md`):
  - Pocket TTS: weights are gated on Hugging Face (login needed), which breaks a hash-pinned public download.
  - XTTS-v2 (Coqui): CPML licence, non-commercial, and about 2 minutes per line on this machine; conflicts with 0005 and 0019.
  - F5-TTS: weights CC-BY-NC. Fish-Speech: community licence with revenue limits. IndexTTS2: custom licence needing an owner ruling.
  - VoxCPM2, Qwen3-TTS, CosyVoice, OpenVoice: permissive, but CPU ports are community-made and unverified here, or slower; may be reconsidered. Zonos: Linux and NVIDIA only.
  - Chatterbox itself was retired upstream in Aug 2026, so every version is pinned and we do not rely on updates.

## Consequences

- The voice engine download is large: about 3.5 GB (3,475,657,942 bytes in the manifest). Setup shows the size before the user agrees.
- **Not verified:** Apple silicon and Windows runs of the engine (wheels and hashes are pinned from PyPI, but the engine was only run on an Intel Mac); nobody has done a listening test of the voices or the quality of cloned speech; the 70 sample voices' provenance and our right to publish them; the in-app microphone recording with a real microphone; the UI in the running app.
- Speech takes minutes per short video on the CPU. Users on slower machines may find it too slow; there is no cloud fallback and no GPU path tested.
- We depend on PyPI, Hugging Face, python-build-standalone and GitHub hosts. Pinned hashes catch a changed file, not a removed one.
- Chatterbox is no longer maintained upstream. Security or compatibility fixes are ours to do.
- Voice cloning is a misuse risk (impersonation). The rights confirmation is self-declared and unchecked.
- ADR 0007 and 0013 keep their history; their voice parts are amended here.
