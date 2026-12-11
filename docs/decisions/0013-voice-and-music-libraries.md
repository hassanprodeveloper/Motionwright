# 0013. Voice and music libraries

Status: Accepted · Date: 2026-12-08 · Amends 0007 · Voice library parts amended by 0027 (sample voices and own voices replace preset voices; "a recording does not speak new text" no longer holds for own voices). The music library is unchanged. · Also amended by 0024 (one element library holds voices, music, images and logos; voice-pack samples appear as `pack-<id>` elements).

## Context

Users want to choose a voice and music for each video, and to bring their own audio. Bundling audio inflates the installer, and a server of our own is out of scope (ADR 0002). Cloning is deferred (ADR 0007).

## Decision

**Two libraries, both plain folders on disk with a small index file.** The user can add, rename and delete entries. Uploads are copied into the app folder, so the original file is untouched. Anything in a library appears in the dropdowns in the generation form, the brand kit and the drawer.

**Voice library**

- **Preset voices** come with the Kokoro voice module that onboarding downloads. They are not in the installer.
- **Narration recordings:** the user can upload a finished recording of narration. It is played as-is as the voiceover for a generation. The app transcribes it locally to time captions. A recording does not speak new text, because that would be voice cloning, which is deferred.
- Voice choices always include "No voiceover".

**Music library**

- **Generated music** is the default. It is made locally by code, so there is nothing to download.
- **Uploaded tracks:** any number, any time.
- **Optional music pack:** a small set of CC0 (public domain) tracks downloaded on request from static files published with our releases, described by a manifest with checksums. No server code of our own. If this is not ready for v1, we ship one or two small CC0 tracks and users manage the rest.
- Music choices always include "None".

**Never a dead end.** The agent can always continue: with presets, generated music, or none. When the user wants something not in the library, the agent offers a button that opens the library form in a slide-over (ADR 0011) and returns to the chat.

## Consequences

- The installer stays small, and the first-run download is the module download we already plan.
- Presets rely on the Kokoro module, so removing the module removes the presets. The Storage screen must say so.
- The "upload a voice" wording in the UI must say "narration recording" so users don't expect cloning.
- CC0 music still needs a license check per track, recorded in the pack's manifest (ADR 0005).
