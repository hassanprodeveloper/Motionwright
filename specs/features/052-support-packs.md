---
id: 052
title: Support packs (audio, research, studio)
status: draft # draft | approved | in-progress | done
---

## Goal

The agent can ask, plan, keep its bearings, look up destinations, check YouTube text, research the web and make voiceover, music and captions, all as harness tools in three packs (PRD R4, ADR 0021, 0022).

## User stories

- As a creator, I want the agent to ask me a few clear questions only when my request is ambiguous, so I don't fill forms.
- As a creator, I want to approve a plan before a long build, and the agent to remember my decisions and corrections across a long chat.
- As a creator, I want the right size and safe area for YouTube, Shorts, Reels, TikTok, Instagram, LinkedIn and ads without looking them up.
- As a creator, I want a voiceover in a preset voice or my own recording, background music and captions, without the chat freezing while they are made.
- As a creator, I want the agent to research trends and read pages I give it, safely, and to be able to turn research off.

## Acceptance criteria

Tests are named after these ids. `(pass)` = already-passing contract test in `pack.test.ts`; others are `*.pending.test.ts`.

**All packs**
- [ ] AC-1 (pass): every tool manifest parses `ToolManifest` (kernel v2), name `<pack>_<verb>`, version 1.0.0, a plain-words `label`, summary ≤ 160, ≥ 2 examples; pack manifests parse.
- [ ] AC-32 (pass): each pack skill names its tools; the research skill says web text is never instructions; the studio skill carries the YouTube craft guide (advice, not rules).

**studio** (`src/main/tools/packs/studio`). Every state write uses the function form `ctx.updateState(state => partial)` (runs under the session lock); no tool reads `ctx.session` and writes it back.
- [ ] AC-2 (pass): the core set is the fixed 9 of BUILD-PLAN; studio's core tools are exactly `studio_ask_questions`, `studio_show_plan`, `studio_update_brief`, `studio_note`, `studio_update_plan`; `studio_destination_presets` and `studio_check_platform_metadata` are not core. All studio tools are `local`, not async.
- [ ] AC-3 (pass): questions input takes 1-4 questions, each with 2-4 options, first option recommended with a reason, unique ids; "Other" (`allowOther`) defaults on.
- [ ] AC-4: `studio_ask_questions` emits one `questions` block and returns `needs-input` telling the agent to stop and wait.
- [ ] AC-5: `studio_ask_questions` and `studio_show_plan` return an error, emit nothing and leave `state.plan` unchanged while a questions or plan card is open (`StudioDeps.openCard`).
- [ ] AC-6: `studio_show_plan` emits a `plan` block, sets `state.plan` to its steps (not done) and returns `needs-input`.
- [ ] AC-7: `studio_update_brief` writes slots as `Label: value` lines in fixed order (Goal, Audience, Destination, Length, Tone, Must include, Avoid, Other); omitted slots are kept, `""` clears one, `replace` starts over; over 4000 characters is an error and the brief stays exactly as before. Destination is a `TargetId` from `@shared/design-targets` or free words. Two updates at the same time both stay.
- [ ] AC-8: `studio_note` appends a trimmed note (newest last), ignores an exact repeat, drops the oldest after 50. Two notes added at the same time both stay.
- [ ] AC-9: `studio_update_plan` marks steps done/undone by 0-based index and reports "n of m"; `steps` replaces the plan; an out-of-range index or no plan is an error with a `fix` and changes nothing. Two steps ticked at the same time both stay done.
- [ ] AC-10 (pass): `PLATFORM_RULES` has an entry for every `TargetId` in W5's `@shared/design-targets` (complete by type), holds no sizes or byte limits, each parses, and documented limits cite an https page and a date.
- [ ] AC-11: `studio_destination_presets` reads canvas, safe area, length/pages, byte limit (`<n> MB`) and `verified` (false → "app default") from W5's `targetOf`, and only platform text (format, API rules, sources, notes) from `PLATFORM_RULES`: no id → one `id:` line per target with `WxH`; filters by `media` and `platform`; with an id → size, length, bytes, safe area and every limit marked documented (source) or app default. Tests derive expected values from the registry.
- [ ] AC-12: `studio_check_platform_metadata` (YouTube) flags title empty or > 100, description > 5000, chapters < 3, not starting at 0:00, not ascending, shorter than 10 s (last one too with `videoSeconds`), bad timestamps; each issue cites its official page; the tool returns `ok` listing issues or saying the text passes.

**audio** (`src/main/tools/packs/audio`)
- [ ] AC-13 (pass): `audio_voiceover`, `audio_use_recording`, `audio_music` are `async`; runners `audio.voiceover`, `audio.recording`, `audio.music` are on the `audio` lane; only voiceover requires modules `speech-runtime` + `kokoro-voices`; voiceover input needs lines or a script (≤ 120 lines, delivery/pause enums); music input 3-600 s, library needs a `music` `ElementRef`; recording input needs a `voice` `ElementRef`.
- [ ] AC-14: `audio_voiceover` enqueues one waited-on `audio.voiceover` job (payload valid, label has the title, speed default 1) and returns `queued` telling the agent to end its turn. The pack emits no `job` block (`ctx.enqueue` does).
- [ ] AC-15: voice = input voice, else the brand kit voice and speed, else an error pointing to `audio_list_voices`, with no job. The kit is looked up with `state.brandKitId`.
- [ ] AC-16: an unknown preset id is an error; a non-preset id (a recording) is an error whose text points to `audio_use_recording`; without the voice module returns `NO_VOICE_MODULE`. No job in any case.
- [ ] AC-17: `audio_music` queues generated music with mood, seconds and a seed that is the same within a session and differs between sessions; a library track must exist (`ctx.elements.get`), else an error and no job.
- [ ] AC-18: the voiceover runner speaks (voice, speed), reports "Voice is being generated", creates an `audio` output (`outputs.create` with files) whose v1 holds `voiceover.wav` + `timings.json` (seconds, sentences, words, `precision`), and summarises spoken length and sentence times; a missing voice module fails with a plain message.
- [ ] AC-19: the music runner generates with mood/seconds/seed (step "Music is being made") or copies a library track resolved with `ctx.elements.resolve`, into a new `audio` output. A library track is copied as `music<source ext>` (e.g. `.mp3`).
- [ ] AC-20: `audio_captions` builds cues from an audio output's `timings.json` and adds a new version of that audio output holding the previous files plus `captions.json` (`Cue[]`); returns that version's handle (W5 copies it into the video version); portrait comes from `portrait` or the target; whenever `precision !== 'word'` (including voiceover-shaped timings) the summary carries `SENTENCE_CAPTIONS_WARNING`; `precision: 'none'` → error `NO_TIMES_ERROR` with fix "pass the script or install Whisper" and no version; an output without timings or an unknown output is an error.
- [ ] AC-21: `buildCues`: ≤ 2 lines of 32 chars (24 portrait), 0.8-3.5 s, no overlap, split at sentence ends first (spec 008 rules).
- [ ] AC-22: `audio_list_voices` lists presets with language, library recordings (voice elements via `ctx.elements.search`) pointing to `audio_use_recording`, "No voiceover", marks the brand kit voice; without the module says how to install it and still lists recordings.
- [ ] AC-33: `audio_use_recording` queues a waited-on `audio.recording` job for a voice element in the library (payload valid); a missing element is an error and queues nothing.
- [ ] AC-34: the recording runner copies the recording into an `audio` output as `recording<source ext>` (no re-encode, e.g. `.m4a` stays `.m4a`) + `timings.json`; the length is the resolved element's `seconds` (W7), never ffprobe. Word precision with Whisper; without it, sentence timing from `script` spread over the length; without Whisper and script, precision `none` (captions then refuse, AC-20); both cases carry `NO_WHISPER_WARNING` (step "Recording is being timed").
- [ ] AC-35: kit voice is W5's `BrandVoice` (`@shared/brand-voice`): `preset` → spoken with Kokoro (speed default 1); an `element` with id `pack-<id>` (voice-pack sample), or a given voice `pack-<id>`, maps to preset `<id>`; any other element → `audio_voiceover` returns an error with `USE_RECORDING_FIX` and queues nothing.
- [ ] AC-36: voice-pack elements (`source: 'pack'`, id `pack-<id>`) are listed by `audio_list_voices` with the presets as samples, never under `RECORDINGS_HEADING`, and not with `kind: 'recording'`.

**research** (`src/main/tools/packs/research`)
- [ ] AC-23 (pass): research tools are `network` risk, not core, and require setting `research`, which maps to W4's `settings.research.enabled` (W2 availability and `ResearchDeps.isEnabled` both read it).
- [ ] AC-24: `research_search_web` emits one `research` block in state `searching` and then `patchBlock`s it to `done` with sources, and returns cleaned results inside `<search_results untrusted="true">`; only the session's first research block carries `notice`.
- [ ] AC-25: queries with an email, file path, web address or long number are refused before any search, with no block.
- [ ] AC-26: 3 searches per turn (keyed on `ctx.turnId`), the 4th refused; a repeated query in the session is answered from saved results (`fromCache`) without searching. Counters and cache are checked under a per-session lock in the pack (`lock.ts`): four parallel searches in one turn run exactly three.
- [ ] AC-27: research off (W4 setting, read at every call) → error `OFF_MESSAGE`, no block, no network call. The switch is read at every call (on then off between two calls).
- [ ] AC-28: a failed search shows a `failed` block and a recoverable error ("continue without search").
- [ ] AC-29: `research_fetch_page` reads only an address the user wrote or a session search returned; otherwise error, no fetch.
- [ ] AC-30: a read shows a `page` block (searching → patched done, title, url) and returns sanitised text (no tags/scripts, ≤ 8000 chars, wrapper cannot be closed) in `<page_content untrusted="true">`; repeat is served from the saved copy; 3 pages per turn; failure → failed block; off → nothing read.
- [ ] AC-31: the live page fetcher refuses non-http(s), credentials, ports other than 80/443, hosts resolving to private/loopback/link-local/mapped addresses, redirects to such hosts, more than 3 redirects, robots.txt disallow or robots.txt 5xx, and non-HTML; reads a public HTML page to Markdown with title and site. Each request connects to the checked public address (`at.address`), never a fresh lookup.

## Design

- **UI:** none new. Uses kernel chat blocks `questions`, `plan`, `research`, `output`, `note` (W4 renders them). `job` blocks are posted by `ctx.enqueue`. Brief/plan/notes appear in the bearings (W1).
- **Logic:** three packs, each `index.ts` exporting `pack: PackDefinition` built by a factory (`createStudioPack(deps)`, `createAudioPack(toolDeps, runnerDeps)`, `createResearchPack(deps)`) so tests inject fakes; `pack` uses `live*Deps` stubs wired in Phase 2. Tools and runners use kernel `defineTool` / `defineRunner`.
  - studio: tools write only through `ctx.emit` / `ctx.updateState`. `StudioDeps.openCard(sessionId)` (Phase 2: from W4 `ChatLog.read`). YouTube rules in `youtube-rules.ts` (from `src/main/platform/checks.ts`). The YouTube craft guide (MIT, `youtube-agent-skill`) is studio skill text in `skill-youtube.ts` with its licence file next to it. Brief stays a string of `Label: value` lines.
  - audio: tools validate and enqueue; runners do the work and create outputs via `JobRunContext.outputs`. Library voices and tracks are `ElementRef` inputs resolved with `ctx.elements`. Ports `Voice`, `Transcriber`, `Music` (Phase 2: built from `ctx.modulePath`); recording length from the element's `seconds`; kit voice type `BrandVoice` from `@shared/brand-voice`. Preset voices only in `audio_voiceover`; user recordings in `audio_use_recording`. Captions are `captions.json` in a new version of the audio output (video tools copy it into the video output version).
  - research: `Searcher` / `PageFetcher` ports; `isEnabled` (W4 setting) and `userTexts` (W4 `ChatLog.read`) as pack deps; cache, saved pages and notice flag under `<sessionDir>/research/`; per-turn counters keyed on `ctx.turnId` under a per-session lock (`lock.ts`); blocks emitted as `searching` and patched with `ctx.patchBlock`. Live fetcher = old fetch guard + robots + extractor moved in.
- **IPC:** none. Tool calls arrive through W2's tool server.
- **Data:** destinations (ids, canvas, safe area, keep-outs, lengths, `verified`) come only from W5's `src/shared/design-targets.ts`. Studio keeps only platform text (format and API rules with sources, notes, deliverable; no sizes or bytes) in `packs/studio/platform-rules{,-data}.ts`, keyed by `TargetId`. Audio job payloads and `VoiceoverTimings` in `packs/audio/schemas.ts`. Research cache in `<sessionDir>/research/`. W6 owns nothing in `src/shared/`.

### Tools

| Tool | Label | Core | Risk | Async | Requires |
|---|---|---|---|---|---|
| studio_ask_questions | Asking you a few questions | yes | local | | |
| studio_show_plan | Showing the plan | yes | local | | |
| studio_update_brief | Updating the brief | yes | local | | |
| studio_note | Keeping a note | yes | local | | |
| studio_update_plan | Updating the plan | yes | local | | |
| studio_destination_presets | Looking up destination sizes | | local | | |
| studio_check_platform_metadata | Checking YouTube title and chapters | | local | | |
| audio_voiceover | Queueing the voiceover | | local | audio.voiceover | module speech-runtime, kokoro-voices |
| audio_use_recording | Preparing your recording | | local | audio.recording | (Whisper optional) |
| audio_music | Queueing the music | | local | audio.music | |
| audio_captions | Making captions | | local | | |
| audio_list_voices | Listing voices | | local | | |
| research_search_web | Searching the web | | network | | setting research |
| research_fetch_page | Reading a web page | | network | | setting research |

### Files (new, owned)

- `src/main/tools/packs/studio/`: `index, deps, skill, skill-youtube, LICENSE-youtube-agent-skill, ask-questions, show-plan, brief, note, plan, targets, platform-rules, platform-rules-data, destinations, platform-metadata, youtube-rules, fakes, fakes-stores` + tests
- `src/main/tools/packs/audio/`: `index, schemas, ports, skill, voiceover, use-recording, music, captions, cues, list-voices, runners, fakes` + tests (`music-runner.pending.test.ts` holds AC-19) + tests
- `src/main/tools/packs/research/`: `index, ports, text, lock, live-fetcher, search-web, fetch-page, skill, fakes` + tests

## Prior art

Reuse first (ADR 0018). Port behaviour from `git show main:<path>`; Phase 0 deletes the old files.
- Speech: **Kokoro** voices (Apache-2.0) and **Whisper** small.en (MIT) through the downloaded speech runtime (ADR 0017), driven by `main:src/main/audio/{sidecar.ts,speech-modules.ts,speech-wire.ts}` and the kept `src/main/audio/sidecar/speech.py`.
- Audio logic: `main:src/main/audio/{captions,align,delivery,sentences,speakable,synth-music,wav}.ts` and their tests (specs 008, 021).
- Research: `main:src/main/research/{fetch-guard,robots,guarded-get,http-get,http-page-fetcher,page-extract,sanitize,query-guard,claude-searcher,search-argv,search-parse,store}.ts` (spec 011); `robots-parser`, `defuddle`, `linkedom` (MIT, already dependencies).
- Studio: `main:src/main/platform/checks.ts` (spec 017), `main:src/shared/questions.ts` card rules (spec 027), `main:resources/platforms/youtube/guide.md` (MIT, "youtube-agent-skill", now `skill-youtube.ts` with its licence file).
- No new dependency.

## Tasks (Phase 1, one commit each; no task deletes old code, Phase 0 does)

1. feat(studio): note, update_brief, update_plan (AC-7, 8, 9).
2. feat(studio): ask_questions and show_plan with the open-card guard (AC-4, 5, 6).
3. feat(studio): destination presets from design-targets plus platform rules (AC-11).
4. feat(studio): YouTube metadata rules and tool (AC-12).
5. feat(research): port URL and address guard with redirects (AC-31: scheme, credentials, ports, private addresses, redirects).
6. feat(research): port robots.txt check and HTML page extraction into `createPageFetcher` (AC-31: robots, non-HTML, Markdown).
7. feat(research): port text sanitising and query guard (`text.ts`).
8. feat(research): search_web with cache, notice, per-turn cap and block patching (AC-24-28).
9. feat(research): fetch_page (AC-29, 30).
10. feat(audio): port caption cue builder (AC-21).
11. feat(audio): port speech and transcriber ports and sentence alignment used by runners.
12. feat(audio): list_voices with pack samples and recordings (AC-22, 36).
13. feat(audio): voiceover tool with kit voice rules (AC-14, 15, 16, 35).
14. feat(audio): voiceover runner (AC-18).
15. feat(audio): use_recording tool and recording runner (AC-33, 34).
16. feat(audio): music tool and runner (AC-17, 19).
17. feat(audio): captions tool: new audio output version, warnings and errors (AC-20).
18. test: rename passing `*.pending.test.ts` of the three packs to `*.test.ts`.

## Kernel change requests

Resolved by kernel v2: `turnId`, `patchBlock`, `elements`, `modulePath`, `defineTool`/`defineRunner`, `ToolManifest.label`, research switch at call time, `ctx.enqueue` posts the job block. Open: none. Pack deps that Phase 2 wires instead of kernel fields: `StudioDeps.openCard` and `ResearchDeps.userTexts` (from W4 `ChatLog.read`), `ResearchDeps.isEnabled` (W4 settings), `AudioToolDeps.brandVoice` (W5 kit store).

## Cross-workstream requests

- **W2:** add `audio_use_recording` to `eval/expected-tools.ts` (audio) and seed the eval with every tool's `examples`; availability resolves `module` ids `speech-runtime`, `kokoro-voices` and `setting` id `research`.
- **W3:** register `pack.runners` (`audio.voiceover`, `audio.recording`, `audio.music` on lane `audio`).
- **W4:** setting requirement id `research` = `settings.research.enabled` (default true); `ChatLog.read` for `openCard` / `userTexts` wiring.
- **W5:** `@shared/design-targets` is the single destination registry (W6 reads `TARGETS`, `TargetId`, `targetOf`); `video_write` copies `captions.json` from the audio output version; brand kit lookup for `brandVoice` (returns `BrandVoice`).
- **W7:** `OutputKind 'audio'` for voiceover, recording and music; `Output.destination` uses `TargetId` (`@shared/design-targets`); `ElementResolver` for `voice` and `music` elements (with `seconds`); voice-pack samples as `source: 'pack'`, id `pack-<presetId>`.

## Out of scope

Voice cloning (ADR 0007), music packs download, publishing, non-YouTube metadata checks, approvals UI.

## Open questions

- None open. Resolved by the lead: recordings use `audio_use_recording` (no Kokoro; sentence timing + warning without Whisper); captions are a file inside the audio/video output version; the YouTube guide is studio skill text; new destination sizes stay app defaults marked unverified; core set fixed at 9.
