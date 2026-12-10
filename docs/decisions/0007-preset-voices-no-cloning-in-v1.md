# 0007. Preset voices only; voice cloning deferred

Status: Accepted, partly superseded · Date: 2026-12-08 · Amended by 0013 (voice and music libraries) and by 0021 (voice samples and cloned voiceover: preset voices removed, own voices and cloning allowed with a rights confirmation, in-app-only recording rule dropped)

## Context

Creators need narration. Early prototypes of this idea (the Kine videos) used the on-device Kokoro model with a preset voice, local word-timing from Parakeet and music synthesized in code. No voice cloning was ever used, despite an earlier assumption. Cloning is a heavy, unproven feature on ordinary hardware and carries misuse risk (impersonation).

## Decision

For v1:

- Narration uses preset voices from a curated catalog, starting with Kokoro. A brand kit stores one voice and a speed, and every video using that kit uses them.
- The voice catalog records each voice's license and whether commercial use is allowed. Only clearly royalty-free voices are listed.
- Users cannot import a voice sample. There is no voice cloning in v1.

When cloning is added later (separate decision, built from scratch):

- Voices are recorded inside the app only, with no file import.
- The user reads a random passage chosen by the app. The app transcribes the recording locally and checks that it matches the passage, so a pre-recorded clip of someone else cannot be replayed.
- The user confirms the voice is their own. Voice data stays local. Output is watermarked if the model supports it.
- These measures discourage misuse but cannot prevent it, and the docs say so.

## Consequences

- v1 ships faster and runs on modest machines.
- The Voice capability (0003) is designed so a cloning module can be added without changing callers.
- Model and weight licenses for cloning (see 0005) are checked when the feature is planned, not now.
