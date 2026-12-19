---
id: 064
title: Import your own voiceover from a file, straight from the chat
status: in-progress
---

## Goal

The user picks an audio file from Finder/Explorer in the chat composer and the agent uses it as the video's voiceover, without a detour through the Library.

## What exists (verified in code)

- `elements:import {kind:'voice'}` opens a native file dialog and imports voice elements (`src/main/elements/importer.ts`, rules in `rules.ts`: type sniffed from bytes, length probed).
- `audio_use_recording` plays a voice element as the voiceover and times it (word times with Whisper, else sentence times from `script`); `audio_captions` works on its output.
- The composer accepts @-mentions of elements and attaches **images only** (`attachments:pick`, `ATTACH_LIMITS`).
- Gap: no composer action for audio, no drag-and-drop of audio, and the agent is not told that a mentioned voice element means "use this as the voiceover now".

## User stories

- As a creator, I click "Add voiceover" in the composer, pick `intro.mp3`, and it shows as a chip; I write "make a 30 s video to this" and the agent builds the video on my audio.
- As a creator, I drag an audio file onto the chat to do the same.
- As a creator, the file is also saved in my Library (Voices), so I can reuse it later with an @-mention.

## Acceptance criteria

- [ ] AC-1: composer has an "Add voiceover" action (next to Attach images). It opens the native dialog filtered to mp3, wav, m4a, ogg, flac (`IMPORT_RULES.voice`: up to 200 MB and 15 minutes, `src/shared/assets/library.ts`); multi-select off.
- [ ] AC-2: the chosen file is imported as a `voice` element through the existing importer (same validation, same refusal messages) and added to the draft as a mention chip; no new storage.
- [ ] AC-3: dropping an audio file on the chat does the same as AC-1; dropping a non-audio, unsupported or too-long file shows the importer's plain refusal and changes nothing.
- [ ] AC-4: a draft with a voice mention and no text can be sent; the message shows the chip with a play button.
- [ ] AC-5: the audio skill tells the agent: a mentioned voice element is the user's own recording; use `audio_use_recording` without asking which voice, pass `script` if the user gave it or ask once for the text when Whisper is not installed; build scenes to its sentence times.
- [ ] AC-6: if the agent has no script and no Whisper, it asks the user (via `studio_ask_questions`) for the spoken text or accepts sentence-less timing with the existing warning.
- [ ] AC-7: the imported file also appears in Library → Voices; deleting the element later does not break videos already made (outputs keep their own audio copy).
- [ ] AC-8: tests use fakes (dialog and importer ports); no real audio engine needed. `pnpm check` green.

## Design

- **UI:** `ComposerTopActions` gets an "Add voiceover" button (Astryx, mic/waveform icon); `ChatComposer` handles drop for audio; chip reuses the mention chip. Read `docs/UI-ASTRYX.md` first.
- **Logic:** renderer `lib/chat/composer-actions.ts` gets `addVoiceFromImport(draft, batch)`; main reuses `elements:import`, no new importer. Skill text change in `src/main/tools/packs/audio/skill.ts`.
- **IPC:** none new if `elements:import` already returns the new element ids (ImportBatch); otherwise add `elements:importVoiceForChat` in `contract-elements.ts` returning the element. Drop path needs a main-side import by path: add `elements:addFromPath` only if `elements:add` cannot take a dropped file's bytes (decide in task 1).
- **Data:** none; a voice element is the existing record.

## Prior art

Search done first per ADR 0018: this is wiring of existing parts (elements importer, `audio_use_recording`, mention chips); no external library needed. Open Design's "inputs gate Send" idea is not needed here.

## Out of scope

- Audio in the Library for music (separate), recording from the microphone (spec 058 has it), trimming/editing audio, noise removal, voice cloning from the file, multiple voiceovers per video.

## Tasks (one vertical slice, atomic commits)

- [x] T1 tests first: draft helper adds a voice mention from an import batch; refusal leaves draft unchanged.
- [x] T2 composer "Add voiceover" button -> `elements:import` -> chip.
- [ ] T3 drag-and-drop of audio onto the chat (decide the path-import channel here).
- [ ] T4 skill text + tool description: mentioned voice = use `audio_use_recording`.
- [ ] T5 end-to-end test with fakes: import -> mention -> agent calls `audio_use_recording` -> video job gets the audio output.
- [ ] T6 docs: `docs/USER-GUIDE.md` section "Use your own voiceover".

## Open questions

- Is the existing 15-minute voice limit enough for narrations? (Assumed yes; no change planned.)
- Show a waveform/duration on the chip, or just name + play?
