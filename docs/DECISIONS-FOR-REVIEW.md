# Decisions made while the owner was away

Each entry: what was decided, why, and how to change it. Owner reviews and may override.

## Slice 4 (build and watch)

- Video playback via a read-only custom protocol limited to generation folders; Electron security flags unchanged (owner approved the recommended option). ADR written by the builder.
- Two-stage render: low-res draft first, full HD final only after the owner approves the draft (owner decision).
- Failed render goes back to the agent automatically, capped retries, then error block with Retry (owner decision).
- Generic-looking output accepted until slice 7; temporary canvas sizes per kind (see spec 004).

## Process

- Workflow copied from the Kine app: see `docs/WORKFLOW-FROM-KIND.md` and `.claude/agents/mw-*.md`.
- Orchestrator delegates all building, review and verification to workers; compacts after each slice.
- Where a spec has an open question the ADRs don't cover, the recommended option is chosen and logged here.

## Slice 4 outcome (needs owner confirmation)

- **ffprobe module** added (same pinned ffmpeg-static b6.1.1 release; Hyperframes fails without it). Noted under ADR 0015. Confirm it is within the ADR.
- Draft is not smaller than final: Hyperframes cannot render below the canvas, so the draft is 15 fps at draft quality.
- Compositions load GSAP from a CDN, so rendering needs internet (consider bundling GSAP locally later).
- Retry re-renders the current composition rather than starting an agent turn.

## Slices 5-7 (taken by orchestrator, owner away; full lists under "Decisions taken" in each spec)

- 005: trash in `<generation>/.trash/`; rollback also restores settings and brief; edits need no new plan approval; rollback refused while busy.
- 006: no persisted index; lazy thumbnails; global trash with undo toast; filter by kind only.
- 007: two original style packs (upstream licences unverified); Impeccable/craft-guide adapters deferred; render proceeds after one lint auto-fix pass; swatch previews; guides capped at 3000 chars.
- Build order: 005 first, then 006 and 007 in parallel worktrees.

## Slice 5 outcome (needs owner confirmation)

- Added a `versions:detail` channel (settings snapshot and file list) beyond the two in the spec; the drawer needs it.
- A new or rebuilt agent session receives the current composition files in its context (capped), and roll back clears the stored session id. Reason: the agent cannot read files, so after a roll back it would rebuild from memory of the removed version. Costs extra tokens only on those turns.
- Request text is recorded on a version only for edits (when a version already exists); v1 has no request.
- Rolling back to a draft version is allowed; the next render then replaces that draft in place (slice 4 rule).
- The trash holds whole version folders and is never cleaned yet (slice 16).

## Slices 8-9 (specs written; OWNER DECISION NEEDED for 008)

- **BLOCKED: Kokoro narration** — its phonemizer bundles espeak-ng (GPL-3.0). 008 tasks 16-17 will not be built until you rule on licence/approach (ADR 0005/0015 style separate-download program may apply). Other 008 tasks proceed.
- Transcriber runtime recommended: faster-whisper in the same Python runtime; Intel Mac wheel availability unverified.
- 12 decisions each in specs 008 and 009 (e.g. single mixed soundtrack, new `poster` destination, no draft stage for stills).

## Slice 8 licence decision (taken by orchestrator at owner's instruction: "choose the most suitable option")

- Kokoro narration runs as a **separately downloaded program/runtime** (Python sidecar started as a subprocess), and espeak-ng is a **separate downloaded GPL program** it calls, exactly the ADR 0015 pattern for ffmpeg. The app never links or bundles GPL code, so the app licence is unaffected. Download-only, with version and sha256 pinned in the manifest, plus a short ADR (0017) written by the slice 8 builder.
- Transcription: faster-whisper in the same Python runtime. If an Intel Mac wheel is unavailable, fall back to captions from the narration script's own timing (no transcription needed for generated narration) and say so in the spec.
- Tasks 16-17 are therefore unblocked, under these conditions.

## Slice 6 outcome (needs owner confirmation)

- `GalleryItem` also carries `dependents` (names, empty today) so the delete dialog needs no sixth channel.
- `gallery:list` waits for missing thumbnails (one ffmpeg at a time, only the first time); a thumbnail is remade when the video is newer.
- CSP gained `img-src app-media:` (thumbnails); media server now serves `.jpg` as well as `.mp4`.
- Added `ChatService.isBusy` (same check roll back uses) for the delete refusal.
- Export from the native save dialog was unit-tested only (not driven in the real app).

## Slice 7 outcome (needs owner confirmation)

- Style packs are bundled into the main process with `import.meta.glob` (no packaging step); guides are capped by truncation at 3000 chars.
- Severities: text under 1.5% of canvas height and contrast under 3 are errors; small text under 2.5%, extra fonts, emoji icons and purple-to-blue gradients are warnings. Only errors trigger the one fix pass, tracked per agent turn.
- The start form drops an unknown style id instead of failing. The final result block reuses the draft checks. Real check: structural lint fix pass not seen alone; craft errors were seen to pass through (errors kept, render went ahead, checks saved on version.json).
- Licences: iart-ai/motion-skills reports MIT but unaudited; stickman-video-director has no single official repo (ADR 0005 note).

## Slices 10-11 (specs written, open questions for owner)

- 011: WebSearch availability on every plan and fit with Anthropic terms, privacy wording, and cost per search are open. Default: research on with notice and switch; degrade gracefully if WebSearch is unavailable.
- 010: font-preview CSP/app-media, font licence wording, whether the agent sees the logo. Recommended defaults are in the spec.

## Slice 8 outcome (needs owner confirmation)

- Kokoro uses the int8 model (92 MB), not fp32. numpy is pinned to 2.2.6 (2.4 needs macOS 14). Modules are split: `speech-runtime`, `kokoro-voices`, `whisper-small-en` (optional, about 131 + 115 + 464 MB on darwin-x64). Runtime health timeout is 120 s (first import is slow).
- Licence: GPL parts (phonemizer, espeakng-loader) live only in the separately downloaded runtime and run as a subprocess (ADR 0017). Legal review is still due in slice 18.
- Mono to stereo upmix is -3 dB. Soundtrack length is max(music, narration + 1 s). Captions default on when a voice is set. Intermediate audio is removed only after the final render; `make_music` refuses to replace a soundtrack whose narration state is gone.
- Picking a new library entry from the slide-over sends a chat message so the agent calls `update_settings`.
- Gaps: preset voice preview samples not built; native import dialog unit-tested only; Windows and arm64 runtime runs not done (hashes and wheels verified by download only). Captions use transcript spelling when script word count differs.
- Measured on Intel Mac: Kokoro about 1.5 s compute per audio second (cold), Whisper small.en about 4 s for 5 s of audio.

## Slice 10 outcome (needs owner confirmation)

- CSP gained `font-src app-media:` and `app-media://brand/<kitId>/<file>` serves kit logos and fonts (ADR 0016 amendment); brand responses add `access-control-allow-origin: *` so fonts load cross-origin.
- An eleventh channel `brand:styles` lists style packs for the editor; the form block gained an optional `error` so a bad brand-basics answer shows in the form and no agent turn runs.
- Brand-basics fills the other three colours with defaults (second = accent, background white, text near black); fonts default to `sans-serif`. A kit voice stores its speed but the start form's "From brand kit" uses the voice id only.
- The agent's context shows the generation's own copy (`brand.json`), so the block also appears for an unsaved brand-basics answer. `composition/brand/` is left out of the composition text sent to a rebuilt session.
- Real run (real Claude CLI, Hyperframes): kit created in the UI, picked in the start form, agent used its colours, local .ttf font and .png logo rendered in the draft, kit delete kept the old draft files, "no kit" showed the basics form (invalid colour refused, valid answers with save made a kit). Not driven: the native file dialogs (assets were placed in the kit folder by script); svg and woff2 are covered by unit tests only. `astryx doctor` reports stale local theme builds (already so before this slice).
