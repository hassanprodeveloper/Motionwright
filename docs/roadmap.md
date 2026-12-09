# Roadmap: v1 as vertical slices

Status: draft for review · Applies to: v1 · Revised 2026-12-08 for the agentic chat model (ADRs 0010 to 0014)

## How to read this

Each slice is a complete, working feature from the screen down to the data: UI, logic, the IPC layer between Electron's windows, and storage. No slice is "just the database" or "just the UI". A slice is finished when a user can do the described thing in the real app.

Working rules (from the project instructions):

- Finish one slice before starting the next.
- Break each slice into small tasks. Each task is one commit (Conventional Commits) and leaves the build working.
- Before starting a slice, write its spec as `specs/features/NNN-name.md` (small, one slice per file, schemas in `src/shared/`).
- When a slice is done, log one Traject entry for the whole slice.

Terms are in [GLOSSARY.md](GLOSSARY.md). Decisions are in [decisions/](decisions/README.md). Scope is in [vision.md](vision.md). Screens are in [wireframes/index.html](wireframes/index.html).

## Order at a glance

| #   | Slice                               | User can now...                                                                         |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------- |
| 0   | Claude terms check (gate, not code) | Know whether the product model is allowed                                               |
| 1   | Claude readiness                    | Open the app and see if Claude is ready, with a fix for each problem                    |
| 2   | Tool setup                          | Let the app install what it needs, with progress and resume                             |
| 3   | Start and chat                      | Start a generation, answer the setup form and agree a plan with the agent               |
| 4   | Build and watch                     | Have the agent build the video and watch it in the chat                                 |
| 5   | Edits and versions                  | Ask for changes, see v1, v2, v3, and roll back                                          |
| 6   | Gallery                             | See everything they made, browse older versions, and jump back into a generation's chat |
| 7   | Quality guardrails and styles       | Pick a style and get output that does not look generic                                  |
| 8   | Voice, captions and music           | Get narration, captions and music from their own libraries                              |
| 9   | Images, sliders and PDF posts       | Make the other kinds of output                                                          |
| 10  | Brand kits                          | Save a brand and apply it to anything they make                                         |
| 11  | Web research                        | Let the agent research ideas, with sources shown                                        |
| 12  | AI-assisted brand kit               | Build a brand kit from a description, logo or website                                   |
| 13  | Destination presets                 | Export correctly for every supported destination                                        |
| 14  | Design brief                        | Copy a design and use it to start another generation                                    |
| 15  | Collections                         | Group generations that share a brand kit, a preset and a design brief                   |
| 16  | Storage and data control            | See disk use, clear version history, undo deletes, export everything                    |
| 17  | Platform assistants                 | Get platform-specific help (hooks, titles) for YouTube                                  |
| 18  | Release                             | Install the app on macOS and Windows with confidence                                    |

Slice 16 can move earlier if disk use becomes a problem during testing. Slices 10 and 13 can swap. The rest depend on the ones above them.

## Slice 0. Claude terms check (gate)

Not code. Read Anthropic's current terms for products built on Claude Code and decide whether ADR 0004 holds. If it does not, stop and revise the plan before slice 3. Output: a short note added to ADR 0004.

## Slice 1. Claude readiness

**Outcome:** the app opens, finds the user's Claude CLI, and shows one of: ready, not installed, installed but broken or missing, or not signed in. Each state has a clear next step and a "re-check" button.

- UI: first-run screen and a status indicator in the app shell.
- Logic: health check for the three states in ADR 0004, run at every launch.
- IPC: a `claude:status` call and an event when status changes.
- Data: app data folder created, settings file with schema validation.
- Tasks: app shell and navigation; data folder and settings; CLI detection; sign-in check; status screen with fix steps; tests with a fake CLI.

## Slice 2. Tool setup

**Outcome:** onboarding detects the machine, then downloads the required tools (ffmpeg, a browser engine, Hyperframes) with per-item progress, sizes, resume after interruption and a repair button.

- UI: onboarding checklist with progress, sizes, skip for optional items.
- Logic: module registry and manifests (ADR 0003), pinned downloads per OS, hardware detection, health check per module.
- Data: installed-module state, tool folder in the app data directory.
- Tasks: manifest schema; registry loader; downloader with resume and checksum; hardware detection; per-module health checks; repair flow; ffmpeg module; browser module; Hyperframes module.

## Slice 3. Start and chat

**Outcome:** the user clicks New, picks what they are making (kind and destination, locked), sees the app's first message as a settings form, submits it, and chats with the agent, which asks follow-up questions and proposes a plan.

- UI: start dialog, chat page with typed message blocks, form block, plan block, locked chips in the header.
- Logic: Claude CLI adapter (start, stream, resume, cancel); generation folder and state files (settings, brief, decisions, feedback); agent session prompt with the scope rules (ADR 0011); app tools for forms and settings; locked-field enforcement.
- IPC: generation create, send message, stream events.
- Data: generation record and chat log.
- Tasks: block schemas; Claude adapter plus a fake agent for tests; state files; start dialog with a minimal destination list; chat UI; form block; plan block; off-topic and locked-field tests; error states.

## Slice 4. Build and watch

**Outcome:** the user approves the plan, the agent writes the composition, the app renders it, and the progress and the finished video appear in the chat.

- UI: progress block, result block with player, error block with retry.
- Logic: Renderer capability and Hyperframes adapter; render queue with cancel and retry; app tools for writing files, rendering and showing the result.
- Data: version v1 saved with its files, source and settings snapshot.
- Tasks: Renderer interface and contract test; Hyperframes adapter; render progress events; result and error blocks; saving v1; failure handling for model and render errors.

## Slice 5. Edits and versions

**Outcome:** the user asks for changes in the chat. Each change builds a new version. A drawer lists versions, any version can be played, and roll back makes an older version current and deletes the newer ones. Editing always continues from the current version.

- UI: version selector, drawer with settings (locked fields shown), versions and files; roll-back confirmation.
- Logic: edit flow that updates the feedback file and builds the next version; roll back with trash and the number rule from ADR 0010.
- Data: version records; feedback log used in every later turn.
- Tasks: version schema; edit turn handling; version list and playback; roll back with trash; feedback log injected into context; tests for numbering after roll back.

## Slice 6. Gallery

**Outcome:** one page with every generation's current version, including one-offs and collection items. Opening an item shows a preview of the generation, its previous versions (preview-only, or roll back to one), and a **Continue in chat** button that opens the chat to modify it. The user can also filter by kind, rename, export and delete.

- UI: grid with thumbnails and a version badge, filters; a generation detail page with a player or viewer, the settings, the version list, "Continue in chat", and a banner when an older version is being previewed ("Back to current", "Roll back to this version").
- Logic: thumbnail creation; preview of any version; delete with dependency check; open a generation's chat; roll back from the detail page reuses slice 5.
- Data: gallery index over generations and versions.
- Tasks: list and thumbnails; detail page with preview; previous versions list and preview; continue in chat (navigation); roll back from the detail page; filters; rename and export; delete with confirmation.

## Slice 7. Quality guardrails and styles

**Outcome:** the user chooses a style, and output passes automatic checks so it does not look generic.

- UI: style dropdown in the start form with previews; a checks summary on each result.
- Logic: Style pack and Design guard capabilities (ADR 0003); lint on every composition before render, then one automatic fix pass.
- Tasks: knowledge-module loader; first style packs (iArt motion-skills, stickman); design-guard interface and contract test; Impeccable and craft-guide adapters; lint-then-fix in the build; style dropdown.

## Slice 8. Voice, captions and music

**Outcome:** videos have narration from a preset voice or an uploaded narration recording, captions timed to the words, and music that is generated, uploaded or from the optional pack. Both libraries are managed in the app and reachable from the chat.

- UI: Library page (voices, music) with upload, rename, delete and preview; slide-over from the chat; "Open Voices" and "Open Music" buttons.
- Logic: Voice (Kokoro), Transcriber and Music capabilities (ADR 0013); timing computed from audio in code; default entries so nobody is blocked.
- Data: library folders and index files; optional music pack manifest.
- Tasks: Kokoro module and preset list; voice adapter and contract test; transcription module; caption builder; music generator; uploads for both libraries; slide-over flow; mixing levels; clean up intermediate audio.

## Slice 9. Images, sliders and PDF posts

**Outcome:** the other kinds work end to end: single image or poster, slider, and PDF post, each with its own destination options and follow-up questions.

- Logic: HTML composition export to PNG and PDF (ADR 0008); slide sequencing; kind-aware agent instructions.
- Tasks: image export; slider export; PDF export; kind-specific start options; gallery support for the new kinds.

## Slice 10. Brand kits

**Outcome:** the user creates, edits, duplicates and deletes brand kits (colors, fonts, logo, style, voice) and picks one in the start form. If the user has none, the agent asks the basics in a short form and can save them as a kit.

- UI: brand kit list, editor with live preview, brand kit dropdown, "no kit" mini-form.
- Data: brand kit records and assets; dependency tracking for delete.
- Tasks: schema; list and editor; asset upload; font loading; voice and style fields; apply to a generation; delete with dependents prompt; save answers as a kit.

## Slice 11. Web research

**Outcome:** the agent can search the web to refine an idea, with every search and its sources shown in the chat. On by default, can be turned off globally or per generation.

- Logic: search app tool (ADR 0012); results saved in the generation folder; untrusted-content handling; first-use notice.
- Tasks: search tool; research block; setting and per-generation switch; notice; caching; tests that page text cannot trigger tools.

## Slice 12. AI-assisted brand kit

**Outcome:** the user describes a brand, or gives a logo or a website address, and gets a draft brand kit to edit and save.

- Logic: colors and fonts extracted by code first (logo palette, website styles); the model only proposes names, pairing and gaps (ADR 0001).
- Tasks: palette extraction from images; website style capture; draft kit proposal; review-and-save screen.

## Slice 13. Destination presets

**Outcome:** every supported destination has correct size, length limit and safe areas, and the agent asks the questions that matter for it (for example the different needs of a LinkedIn document and an Instagram carousel).

- Logic: presets as data; layout rules applied in code; length warnings; destination-specific agent questions.
- Tasks: preset schema and the full list; renderer sizing; safe-area overlay in preview; limit warnings; question sets per destination.

## Slice 14. Design brief

**Outcome:** from any generation the user copies a design brief and pastes it into the start dialog or chat of another generation, which applies the look to its own kind and destination.

- Logic: brief assembled by code from saved state (ADR 0014); design-notes file kept by the agent.
- Tasks: brief schema and builder; copy action; "start from a design brief" field; agent instructions for applying a brief; tests with a Reel-to-YouTube example.

## Slice 15. Collections

**Outcome:** the user creates a collection with a brand kit, a destination preset and an optional design brief, and every new generation started inside it inherits them. Items also appear in the Gallery.

- UI: collection list, playlist-style grid, collection settings.
- Data: collection records and membership.
- Tasks: schema; list and grid; create and edit; start a generation inside a collection; move items; delete with item choice.

## Slice 16. Storage and data control

**Outcome:** the Storage screen shows space by type, clears caches, clears version history for selected generations or all of them (keeping current versions), restores deleted items from a short-lived trash, removes or reinstalls modules and exports the whole data folder.

- Tasks: size accounting; cache cleanup; clear history (selected and all) with space-freed preview; trash with undo and expiry; module remove and reinstall; data export; low-disk warning.

## Slice 17. Platform assistants

**Outcome:** for YouTube, the agent can give hooks, titles and structure suggestions while planning.

- Logic: Platform brain capability with the youtube-agent-skill adapter, behind a feature switch.
- Tasks: adapter and contract test; planning integration; licensing review for the pinned version.

## Slice 18. Release

**Outcome:** a signed, installable app for macOS (Apple Silicon and Intel) and Windows, with a documented support path.

- Tasks: packaging per OS; first-run test on clean machines; copy-diagnostics action; NOTICE file; final licensing audit (ADR 0005); choose the app license; README and contributor guide; release automation.

## After v1

Editing the user's own recordings (video, podcast, Reels, Shorts), clip finding, voice cloning, templates, several outputs per generation, Linux and user-installed modules. Each starts with its own decision record. The v1 interfaces already accept footage so this does not require a rewrite.

## Yearly chore

- Recheck destination presets (`src/shared/presets/`) against the official pages: platforms change limits without notice (spec 013). Instagram in-app Reel limits and all safe areas stay unverified until read.

## Risks that can change the order

- **Slice 0 fails.** The model for the whole app changes.
- **The agent tool and block contract (ADR 0011) is wrong.** Slices 3 to 5 all depend on it, so it is tested with a fake agent before the real one.
- **Hyperframes upstream changes or breaks.** Mitigated by the pinned version and the Renderer contract test.
- **Slow machines.** If renders are too slow, slice 16 and render-queue improvements move earlier.
- **Token use too high.** If a generation costs too much, move context-file work and the lighter-model work earlier.
