# Roadmap: v1 as vertical slices

Status: draft for review · Applies to: v1

## How to read this

Each slice is a complete, working feature from the screen down to the data: UI, logic, the IPC layer between Electron's windows, and storage. No slice is "just the database" or "just the UI". A slice is finished when a user can do the described thing in the real app.

Working rules (from the project instructions):
- Finish one slice before starting the next.
- Break each slice into small tasks. Each task is one commit (Conventional Commits) and leaves the build working.
- Before starting a slice, write its spec as `specs/features/NNN-name.md` (small, one slice per file, schemas in `src/shared/`).
- When a slice is done, log one Traject entry for the whole slice.

Terms are defined in [GLOSSARY.md](GLOSSARY.md). Decisions are in [decisions/](decisions/README.md). Scope is in [vision.md](vision.md).

## Order at a glance

| # | Slice | User can now... |
|---|---|---|
| 0 | Claude terms check (gate, not code) | Know whether the product model is allowed |
| 1 | Claude readiness | Open the app and see if Claude is ready, with a fix for each problem |
| 2 | Tool setup | Let the app install what it needs, with progress and resume |
| 3 | First video | Chat with the AI and get a motion-graphic video |
| 4 | Gallery | See, preview, rename and delete everything they made |
| 5 | Quality guardrails and styles | Pick a style and get output that doesn't look generic |
| 6 | Voice, captions and music | Get narration, captions and background music |
| 7 | Posters and sliders | Make single images, sliders and PDF posts |
| 8 | Brand kits | Save a brand and apply it to anything they make |
| 9 | AI-assisted brand kit | Build a brand kit from a description, logo or website |
| 10 | Destination presets | Export correctly for YouTube, Shorts, Reels, Instagram, LinkedIn, Ads |
| 11 | Collections | Group items that share a brand kit and a preset |
| 12 | Storage and data control | See disk use, clean up, undo deletes, export everything |
| 13 | Platform assistants | Get platform-specific help (hooks, titles) for YouTube |
| 14 | Release | Install the app on macOS and Windows with confidence |

Slices 8 and 10 can swap, and 12 can move earlier if disk use becomes a problem during testing. The rest depend on the ones above them.

## Slice 0. Claude terms check (gate)

Not code. Read Anthropic's current terms for products built on Claude Code and decide whether ADR 0004 holds. If it does not, stop and revise the plan before slice 3. Output: a short note added to ADR 0004.

## Slice 1. Claude readiness

**Outcome:** the app opens, finds the user's Claude CLI, and shows one of: ready, not installed, installed but broken or missing, or not signed in. Each state has a clear next step and a "re-check" button.

- UI: first-run screen and a status indicator in the app shell.
- Logic: health check for the three states in ADR 0004, run at every launch.
- IPC: a `claude.status` call and an event when status changes.
- Data: app data folder created, settings file with schema validation.
- Tasks: app shell and navigation; data folder and settings; CLI detection; sign-in check; status screen with fix steps; tests with a fake CLI.

## Slice 2. Tool setup

**Outcome:** onboarding detects the machine, then downloads the required tools (ffmpeg, a browser engine, Hyperframes) with per-item progress, sizes, resume after interruption and a repair button.

- UI: onboarding checklist with progress, sizes, skip for optional items.
- Logic: module registry and manifests (ADR 0003), pinned downloads per OS, hardware detection, health check per module.
- Data: installed-module state, tool folder in the app data directory.
- Tasks: manifest schema; registry loader; downloader with resume and checksum; hardware detection; per-module health checks; repair flow; ffmpeg module; browser module; Hyperframes module.

## Slice 3. First video

**Outcome:** the user types what they want, the AI asks questions, then builds and renders a motion-graphic video with no footage, and the app plays it back.

- UI: chat view with streaming messages, build progress, video preview.
- Logic: Claude CLI adapter (start, stream, cancel), per-generation working folder, Renderer capability with the Hyperframes adapter, render queue with cancel and retry.
- IPC: start, stream, cancel and render-progress channels.
- Data: generation record (conversation, status, output path).
- Tasks: Claude adapter with a fake for tests; working folder layout; chat UI; Renderer interface and contract test; Hyperframes adapter; render progress; output saved and playable; error handling for model and render failures.

## Slice 4. Gallery

**Outcome:** one page with everything generated, including one-offs. The user can preview, filter by type, rename, re-open a generation's chat, export and delete.

- UI: grid with thumbnails, filters, detail view.
- Logic: thumbnail creation, delete with dependency check, re-open conversation.
- Data: gallery index over generations and outputs, thumbnails.
- Tasks: list and thumbnails; detail and preview; filters; rename and export; delete with confirmation; re-open a generation.

## Slice 5. Quality guardrails and styles

**Outcome:** the user chooses a style, and output passes automatic checks so it does not look generic.

- UI: style picker with previews; a "checks" summary on the result.
- Logic: Style pack and Design guard capabilities (ADR 0003), lint run on every composition before render, one automatic fix pass.
- Data: style catalog from module manifests.
- Tasks: knowledge-module loader; first style packs (iArt motion-skills, stickman); design-guard interface and contract test; Impeccable and craft-guide adapters; wire lint-then-fix into the build; style picker.

## Slice 6. Voice, captions and music

**Outcome:** videos have narration from a preset voice, captions timed to the words, and background music that is generated locally or uploaded by the user.

- UI: voice picker with sample play, music choice, caption style toggle.
- Logic: Voice (Kokoro), Transcriber (Parakeet or Whisper) and Music capabilities; per-sentence pacing; timing computed from the audio in code, not hard-coded.
- Data: voice catalog with licenses; user music assets.
- Tasks: Kokoro module and voice catalog; voice adapter and contract test; transcription module; caption builder; music synthesizer; music upload; mixing levels; clean up intermediate audio.

## Slice 7. Posters and sliders

**Outcome:** the user makes a single poster or image, a multi-slide slider, or a PDF post from a chat, with no brand kit needed.

- UI: output-type choice at the start of a chat; slide strip preview.
- Logic: HTML composition export to PNG and PDF (ADR 0008), slide sequencing.
- Data: outputs of new types in the gallery.
- Tasks: image export; slider export; PDF export; type-aware chat start; gallery support for new types.

## Slice 8. Brand kits

**Outcome:** the user creates, edits, duplicates and deletes brand kits (colors, fonts, logo, style, voice) and applies one to any new generation.

- UI: brand kit list, editor with live preview, "use this kit" in the chat start.
- Logic: kit applied to the AI's brief and to the build; font handling.
- Data: brand kit records and their assets; dependency tracking for delete.
- Tasks: schema; list and editor; asset upload; font loading; voice and style fields; apply to generation; delete with dependents prompt.

## Slice 9. AI-assisted brand kit

**Outcome:** the user describes a brand, or gives a logo or a website address, and gets a draft brand kit to edit and save.

- Logic: colors and fonts extracted by code first (logo palette, website styles); the model only proposes names, pairing and gaps (ADR 0001).
- Tasks: palette extraction from images; website style capture; draft kit proposal; review-and-save screen.

## Slice 10. Destination presets

**Outcome:** the user picks a destination (YouTube, Short, Reel, Instagram post or slider, LinkedIn post, Ad) and the output has the correct size, length limit and safe areas.

- Logic: presets as data; layout rules applied in code; length warnings.
- Tasks: preset schema and the six presets; picker in the chat start; renderer sizing; safe-area overlay in preview; limit warnings.

## Slice 11. Collections

**Outcome:** the user creates a collection with a brand kit and a destination preset, adds generations to it in a playlist-style grid, and every item inherits the shared settings. Items also appear in the Gallery.

- UI: collection list, grid, collection settings.
- Data: collection records and membership; inheritance rules.
- Tasks: schema; list and grid; create and edit; new generation inside a collection; move items between collections; delete with item choice.

## Slice 12. Storage and data control

**Outcome:** the Storage screen shows space by type, clears caches, restores deleted items from a short-lived trash, removes or reinstalls modules and exports the whole data folder.

- Tasks: size accounting; cache cleanup; trash with undo and expiry; module remove and reinstall; data export; low-disk warning.

## Slice 13. Platform assistants

**Outcome:** for YouTube, the user can get hooks, titles and structure suggestions as part of planning a video.

- Logic: Platform brain capability with the youtube-agent-skill adapter, behind a feature switch.
- Tasks: adapter and contract test; planning-chat integration; licensing review for the pinned version.

## Slice 14. Release

**Outcome:** a signed, installable app for macOS (Apple Silicon and Intel) and Windows, with a documented support path.

- Tasks: packaging per OS; first-run test on clean machines; copy-diagnostics action; NOTICE file; final licensing audit (ADR 0005); choose the app license; README and contributor guide; release automation.

## After v1

Editing the user's own recordings (video, podcast, Reels, Shorts), clip finding, voice cloning, templates, Linux and user-installed modules. Each starts with its own decision record. The v1 interfaces already accept footage so this does not require a rewrite.

## Risks that can change the order

- **Slice 0 fails.** The model for the whole app changes.
- **Hyperframes upstream changes or breaks.** Mitigated by the pinned version and the Renderer contract test.
- **Slow machines.** If renders are too slow, slice 12 and render-queue improvements move earlier.
- **Token use too high.** If a generation costs too much, move caching and the lighter-model work earlier.
