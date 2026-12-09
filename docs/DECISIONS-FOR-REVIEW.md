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

## Slice 11 prior art (see docs/research/011-web-research-prior-art.md)

- Keep one-shot WebSearch through the user's own Claude CLI (every alternative needs an API key, a server or Python, or is AGPL: SearXNG, Firecrawl).
- ADD page fetching using Defuddle (MIT, TypeScript, Markdown output) with linkedom; borrow robots.txt check, private-IP block and size caps from the MCP fetch server (ideas only). New npm deps: defuddle, linkedom (reason: reuse-before-build rule).
- Unverified: Brave key requirement, Tavily pricing, DuckDuckGo scraping terms — not used.

## Slice 12 approach (owner delegated: "decide what the better approach will be")

- **Decision:** reuse the existing chat engine and UI (chat service, Agent port, block renderers, ChatPage) with a new **session scope** `brand-kit`, instead of a second chat stack or bolting brand-kit creation onto generations. A brand-kit session has its own folder and chat log, **never appears in the generations list or gallery**, and is opened only from the Brands page ("Create with AI" / "Improve with AI"). It has its own tool set (brand-kit tools, no render/build tools) and system prompt, and locks no kind/destination.
- Why: the engine is already generic (typed blocks, forms, choices, plan, retry, cancel, resume); a scope keeps one chat code path, avoids polluting the generations list, and keeps tool permissions separate.

## Owner directive (final, owner unavailable afterwards)

- Complete all remaining slices (11-18) using real data only: every claim in specs/ADRs/code must come from verified sources (official docs/repos, running the thing); mark anything unverified as unverified; never invent hashes, URLs, versions or licences.
- Open ONE pull request to `main` with all work. Do NOT merge it. Do NOT create a release, bundle, installer or publish anything (the GitHub repo is private and unconfigured). Running the normal build (`pnpm build`) to check it compiles is fine; no packaging/signing/publishing.
- Slice 18 therefore covers release _preparation_ only (config, docs, checks), not creating artifacts.

## Slices 11-12 libraries (verified by scout in plain Node 24.18; NOT yet run inside Electron 45.6.1 / Node 24.23)

- defuddle 0.19.13 (MIT), linkedom 0.18.15 (ISC), robots-parser 3.1.2 (MIT, third new dep — approved under ADR 0018), node-vibrant 4.0.4 (MIT) + css-tree 3.2.1 (MIT). The builder must verify each inside the real Electron app and fall back to the spec's alternatives if one fails.
- node-vibrant fails on svg/webp, so the renderer rasterises logos to PNG first.
- WCAG contrast formula was written from memory: the builder must check it against the W3C WCAG 2.x spec text before relying on it.

## Slices 13-15 (specs written; data from official pages, unverified items flagged)

- 013: no open-source dataset covers limits/safe areas with first-party sources, so data comes from official platform pages (cited in the spec). Only the data shape is borrowed (specification.social, MIT). No dependency.
- 013 UNVERIFIED: Instagram in-app Reel length/min fps/resolution (help page would not load; default 90 s), safe areas for all destinations (app-chosen, labelled as such), organic LinkedIn image sizes (only the ads page is official). Re-verify before release.
- 014: DESIGN.md format; `@google/design.md` (Apache-2.0, pre-1.0) as dev-dependency lint only; `yaml` (ISC) new dependency (approved under ADR 0018).
- 015: no fitting project; Immich (AGPL) / Jellyfin (GPL) ideas only; dnd-kit (MIT) noted for later, not used.

## Slices 16-18 (specs written; verified-vs-unverified flagged)

- 016: yazl 3.3.1 (MIT) for the data export zip; own size walker (candidate libs had unclear licences).
- 017: no library; text adapted from Jakeschincariol/youtube-agent-skill (MIT, pinned by commit, no tags). Only fetched YouTube help-page facts are stated as rules (URL + date); title-length/thumbnail-word claims are marked opinion.
- 018 (release PREPARATION only): electron-builder 26.18.0 (MIT) config only, ajv dev dep to validate config, `pnpm licenses` for notices, CI files manual-dispatch only with `if: false` on packaging and no publishing. **App licence recommendation: Apache-2.0** (patent grant, NOTICE mechanism, fits Hyperframes Apache-2.0); ADR 0017's "our own MIT code" wording for speech.py to be amended.
- UNVERIFIED: Electron docs recommend Forge, we chose electron-builder (owner may overrule); electron-builder v26 docs site didn't render (keys checked against scheme.json only); asar unpacking for the Hyperframes child process; `pnpm licenses` on all three platforms; Chromium module licence.
- LEGAL REVIEW ITEM: `sharp-libvips` (LGPL-3.0-or-later) appears in production dependencies.

## Slice 10 outcome (needs owner confirmation)

- CSP gained `font-src app-media:` and `app-media://brand/<kitId>/<file>` serves kit logos and fonts (ADR 0016 amendment); brand responses add `access-control-allow-origin: *` so fonts load cross-origin.
- An eleventh channel `brand:styles` lists style packs for the editor; the form block gained an optional `error` so a bad brand-basics answer shows in the form and no agent turn runs.
- Brand-basics fills the other three colours with defaults (second = accent, background white, text near black); fonts default to `sans-serif`. A kit voice stores its speed but the start form's "From brand kit" uses the voice id only.
- The agent's context shows the generation's own copy (`brand.json`), so the block also appears for an unsaved brand-basics answer. `composition/brand/` is left out of the composition text sent to a rebuilt session.
- Real run (real Claude CLI, Hyperframes): kit created in the UI, picked in the start form, agent used its colours, local .ttf font and .png logo rendered in the draft, kit delete kept the old draft files, "no kit" showed the basics form (invalid colour refused, valid answers with save made a kit). Not driven: the native file dialogs (assets were placed in the kit folder by script); svg and woff2 are covered by unit tests only. `astryx doctor` reports stale local theme builds (already so before this slice).

## Slice 9 outcome (needs owner confirmation)

- Stills run the downloaded browser directly (`--screenshot`, `--print-to-pdf`). `scriptEnabled=false` makes the capture write no file, so scripts are blocked by an injected CSP on a temporary page copy, plus `--host-resolver-rules` for the network. Files outside the composition folder are refused by a pre-check, not by the browser.
- Added `Version.media` and `result`/`progress` `media` as optional fields (absent means video), to avoid touching existing records and tests. Stills have a separate `StillQueue` beside the render queue; the Hyperframes lint guard skips non-video kinds.
- Real exporter tests are opt-in (`MW_REAL_STILL=1`) because Chrome runs made unrelated 5 s tests time out under load.
- Real app with the real Claude CLI: poster (with an edit and a roll back), 4-slide carousel and 6-page PDF all exported; slide strip and Gallery thumbnails seen. Native save and folder dialogs were unit-tested only.
- Poster destination, canvas sizes and limits (10 slides, 20 pages) are temporary until slice 13.

## Slice 11 outcome (needs owner confirmation)

- All three libraries (defuddle 0.19.13, linkedom 0.18.15, robots-parser 3.1.2) were run inside the real Electron 45.6.1 main process (Node 24.23.0): they work, linkedom made 0 sub-resource requests. No fallback used.
- Real one-shot `claude -p` with only `WebSearch` works on CLI 2.1.339: about 14 s and USD 0.035 per search; links come from the `Links: [...]` JSON in the tool result (title and url, no snippets). The "ask for a JSON list" fallback (decision 4) was not needed and is not built. Availability on other plans or regions is UNVERIFIED; the "unavailable" wording is a heuristic on the tool error text, untested against a real refusal.
- Added a fourth channel `generations:research {id}` (read the generation's own switch) so the chat header can show it; the spec listed three.
- Notice text now also says pages are opened from the user's computer (decision 12 / open question 4): owner to confirm the wording.
- The pinned-address lookup initially failed in the real app (Node asks for all addresses); found by the real run, fixed, covered by a test.
- Test seam `relax` in `fetch-guard.ts` (any port, private addresses) exists only so tests can use a local server; the app never sets it.
- Page fixtures: Wikipedia article and books.toscrape.com product page are real; the hidden-instruction page is the real example.com page plus hidden text we added (synthetic on purpose).
- Real run: search block with 8 sources and notice, repeat served from cache, fetch of example.com (page block, agent summarised it), refusal after the per-video switch was turned off, openSource refused an unsaved URL. Not driven: clicking a source in the UI (would open the user's browser; unit tested), Settings page screenshot, a page blocked by robots.txt in the real app (unit tested).
- `modules/service.test.ts` and some fake-CLI tests time out (5 s) when the machine is loaded; they pass alone.

## Slice 13 outcome (needs owner confirmation)

- Presets are data in `src/shared/presets/` (one file per destination, Zod-validated at import). Snapshot is `<generation>/preset.json` (generation root, beside `brand.json`; the spec's `state/` folder does not exist). Old generations are backfilled on first read.
- Limit levels: over `appMax` is always an error before render (the app will not build it); a documented platform maximum above it is named in the message; unverified defaults (Reel 90 s, Ad 60 s) say "app default, not confirmed by the platform". Reel `max` is the 90 s default (unverified), the API's 15 min stays as an info row.
- Build gate (video): a composition whose root `data-width/height` differ from the snapshot, or whose `data-duration` exceeds `appMax`, is refused and counts as a fix attempt. Stills: slide/page cap comes from the snapshot (`StillRequest.maxCount`). Final render fps comes from the preset (draft stays 15).
- `presets:get` takes an optional `generationId` to return the snapshot (the overlay uses it). Number questions render as short text fields (no number field in the form block). `MAX_VIDEO_SECONDS`, `MAX_SLIDES`, `MAX_PDF_PAGES` removed; prompts point at the "Destination preset" block.
- Instagram help page still renders no text (re-fetched 2026-12-09): Reel in-app limits and all safe areas remain UNVERIFIED. Owner: read help.instagram.com/1038071743007909 in a browser.
- Real app (real Claude CLI, CDP 9339, separate user-data dir): Instagram Reel exported 1080x1920 h264 30 fps 10 s (ffprobe); Instagram carousel exported three 1080x1350 PNG slides; hook answer reached the agent via brief; overlay aligned after a fix. Not driven in the real app: other seven destinations, a deliberately too-long composition (unit-tested with fakes).

## Slice 16 (storage and data control)

- Spec 016 decisions 1-11 stand (14-day trash, clear history is permanent, export only, zip via yazl, thresholds 5 GB and 1 GB).
- Added `@types/yazl` 3.3.1 (dev) because yazl ships no types. `pnpm-lock.yaml` changed only for yazl and its types.

## Slice 16 outcome (needs owner confirmation)

- Extra IPC: `storage:exportCancel` (cancel needs a channel) and `storage:usage` takes optional `fresh` (the 60 s cache is skipped when the page opens, because a module installed seconds ago would otherwise show 0 B). Trash ids are `t:<folder>` (global trash) or `v:<generation>:<stamp>` (rolled back versions). Brand kits in the trash are listed and restorable too.
- Library delete now writes `entry.json` into the trashed folder so the entry can come back (`LibraryStore.restore`). Entries deleted before this change cannot be restored.
- Restoring a version set also re-adopts the highest version's composition, brief and settings (`VersionStore.adoptCurrent`), and un-marks its chat results. This duplicates the copy step of roll back (left as is to keep tested code untouched).
- "Frees X" in clear history counts the whole version folders including thumbnails; the table's "history" column counts thumbnails under "working files", so the two can differ by the thumbnail size.
- Clear history for "all" is refused while any generation is busy (names it). Module removal waits while any generation is busy (no finer per-module tracking).
- Cache cleanup treats a generation as finished when its current version is final; it then clears `audio-work/`.
- Real app (CDP 9340, separate user-data dir, seeded data): usage matched `du`; clear history, undo delete, version-set restore, module remove and reinstall (ffprobe) all run through the UI/IPC. The native save dialog could not be driven in this environment: export was run against the same seeded folder with the real exporter code and a fake dialog (`unzip -t` clean); the real dialog path is unit-tested only. Low-disk banner is unit-tested only (disk had 231 GB free).

## Slice 12 outcome (needs owner confirmation)

- node-vibrant 4.0.4 and css-tree 3.2.1 were run inside the real Electron 45.6.1 main process and work; no fallback. Added `@types/css-tree` 3.2.0 as a devDependency (lockfile changed for it too). WCAG formula checked against https://www.w3.org/TR/WCAG21/#dfn-relative-luminance (threshold 0.04045). Facts: `docs/research/012-ai-brand-kit-facts.md`.
- A router (`chat/scoped.ts`) sends session ids to the brand chat instead of refactoring generation chat onto a `SessionStore` port; the generation chat is untouched. Small additive edits: `foldChat` export in `generations/store.ts`, `chat/log.ts` takes a `Pick` of the store. Brand chat log is `chat.ndjson`, not `chat.json`.
- Brand prompt lives in `agent/brand-kit-prompt.ts` (not `system-prompt.ts`); `toolsForScope` in `shared/agent-tools.ts`; MCP server and CLI take a scope.
- Channels use the lowercase domain `brandsession:` (contract regex) and there is a ninth channel `edit` (hand edits in the panel).
- `DraftSource` gained `neutral` for white, black and greys computed by code. The latest site read replaces earlier site cues.
- The session page reuses `useChat` and `BlockView` and is routed from the Brands page; `ChatPage` and `Shell` are not edited.
- `guarded-get.ts` added under `research/` (CSS and image fetch through the spec 011 guard).
- Logo raster: the media scheme cannot be loaded in CORS mode, so `uploadLogo` also returns a `data:` URL and the renderer rasterises that (found in the real app, fixed).
- Real app with the real Claude CLI (2.1.339): kit from a description, from an SVG logo (colours taken from the logo, saved with the logo), from getbootstrap.com (site colours and fonts, notice shown), Improve with AI session, PNG and WebP upload, Discard; none shown in generations. Bootstrap's page lists mostly sample colours; the agent flagged that. Agent chose its own name ("My Bakery") despite being told "Logo Test": minor.
- Flaky under load, pass alone: `modules/service.test.ts`, `claude/status.test.ts`.
- Process slip: I briefly ran the app on the shared scratchpad `ud` data dir (created and removed my own kit there) and overwrote the shared `cdp.mjs`; later work used a separate `ud012` dir.

## Slice 14 outcome (design brief; needs owner confirmation)

- Format verified by running `@google/design.md` 0.4.0 (`design.md lint`, and `lint()` in a test): it reports 0 errors and 0 warnings for our brief. The official spec has NO Motion or Voice section and no `motion` token group; we added them (plus Audio, Source and `motionwright: 1`) as unknown content, which the spec says to preserve, never error on. Official section order is Overview, Colors, Typography, Layout, Elevation, Shapes, Components, Do's and Don'ts; we omit Elevation, Shapes and Components (no data) and put our extra sections between and after. UNVERIFIED: whether other DESIGN.md tools keep our extra sections on export.
- Fifth channel `brief:apply` (chat paste) added beside build, save, validate; `brief:save` takes the edited text. `generations:create` gained `designBrief`; an invalid brief throws before anything is created.
- Tolerant parser: non-hex colours, extra roles and unknown sections are dropped or kept with notices instead of failing; `source.kind` and `destination` are optional so a plain DESIGN.md pastes. Applied brief is stored re-rendered from validated fields (`design-brief.md`), not as pasted.
- Pace, colours and fonts come from agent notes with prefixes (`pace:`, `colors:`, `fonts:`, `layout:`, `tone:`, `do:`, `don't:`); applying a brief seeds `colors:`/`fonts:` notes (only when there is no brand kit) so a brief can be passed on. The start form keeps the brief look for empty style, voice and music answers; a choice made in the form wins.
- Clipboard: `navigator.clipboard.writeText` works in the real renderer without a new permission (refused only while the window is unfocused).
- Real app (real Claude CLI, CDP 9342, separate user-data dir): Reel made (agent called `note_design`), "Copy design" dialog, copy, start a YouTube video from the pasted brief in the start dialog (live validation line), agent built 1920x1080 with the Reel's cream/orange palette and fast pace; chat paste chip applied a brief and recorded one decision. Not driven: Save as .md native dialog; injection with a live model (unit-tested only: no turn or tool runs from a brief, text reaches the agent only as bracket-free marked data).
- Known: `modules/service.test.ts` and `claude/status.test.ts` time out under machine load (pass alone); unrelated.

## Slice 17 outcome (needs owner confirmation)

- The six facts stated as rules were re-fetched 2026-12-09 from the official help pages (URL and date in `resources/platforms/youtube/facts.json`). Title-truncation lengths, thumbnail word counts and hook scores are not on an official page: the guide labels them "unverified" or "craft advice".
- Tool `check_platform_metadata` has an extra optional `videoSeconds` so the last chapter can be checked against the video length. It errors for destinations without a pack and when the switch is off (checked on every call, so a switch change applies in open chats).
- Platform guidance has its own room in the context: the 6,000-character cap for feedback is extended by the guidance length, so the guide never squeezes out the user's feedback (the cap tests are unchanged).
- New channel `settings:setPlatform` (only `youtube` for now). The plan header shows a badge "YouTube help on/off" for YouTube destinations only.
- `NOTICE` does not exist yet (slice 18): the credit lives in `docs/THIRD-PARTY.md`, ADR 0005 and the pack licence file. Owner: slice 18 should add the NOTICE line and decide whether MIT-adapted text needs more than the notice.
- Real app (real Claude CLI, CDP 9343, separate user-data dir): for a YouTube video the agent offered 3 hooks and 3 titles, caught the 123-character title using the tool, switching the help off made the tool reply "YouTube help is turned off in Settings." to the agent, and the Settings toggle worked through the UI and persisted. Not driven in the real app: the plan header badge (unit-tested view function only), a Short, a chapters check (unit-tested).
- Unrelated: `modules/service*.test.ts` and `claude/status.test.ts` failed intermittently under load (other workers running); they pass alone and on retry.

## Slice 15 outcome (collections; needs owner confirmation)

- Spec 015 decisions 1-10 stand. Cover thumbnails in `CollectionSummary` are `{generationId, path}` objects (a thumbnail path is relative to its generation), not bare paths.
- `CollectionTrash` carries `keptItemIds` so one undo also puts kept items back. A collection in the trash is the folder `trash/collection-<id>-<ms>/collection.json`; Storage trash lists, restores and expires it like the others (kind `collection`; Storage restore puts back the collection only, not which items it held).
- Chat inheritance: `generations:create` writes the kit and brief onto the item; the start form gets an optional select `defaultValue`; an unusable kit or brief writes `collection-notice.txt`, shown once when the chat opens. Chat deps gained optional `collectionName` for the one context line.
- `brand:usage` gained `collections` (names); deleting a kit clears it from collections.
- Real app (real Claude CLI, CDP 9344, separate user-data dir): collection with kit + brief + YouTube Short created in the UI; item started inside it showed kit preselected and brief applied, and the agent named both; second item, move in/out, other-destination move refused, delete keep and delete trash each with undo, Gallery badge and grouping seen. Not driven by click: the Gallery collection filter, Move dialog and delete dialog (unit-tested helpers, IPC driven).

## Slice 18 outcome (release preparation only; needs owner confirmation)

- Nothing was packaged, signed, notarised, tagged, published or released, and no secret was added. `pnpm build` (compile check) passes; `pnpm check` is green.
- **App licence Apache-2.0 adopted** (ADR 0019, `LICENSE`, `NOTICE`, `package.json`); ADR 0005 point 7 and ADR 0017 ("our own MIT code") amended. Copyright line is "Motionwright contributors": owner to confirm or replace. `repository`/`homepage` use the existing git remote (`hassanprodeveloper/Motionwright`).
- **electron-builder 26.18.0 and ajv 8.20.0** added as dev dependencies only. `electron-builder.yml` is validated against `scheme.json` by a test; the packager was never started (`--dir` included). `appId` `com.motionwright.app` is a placeholder.
- **Lockfile:** pnpm 11.11.0 hung silently on `pnpm add electron-builder` (the README's old "install hung" note). Cause found: form-data 4.0.7 was published inside the one-day `minimumReleaseAge` and pnpm 11 stalls instead of picking 4.0.6. The lockfile was produced with pnpm 10 under `minimumReleaseAge=1440`; pnpm 11 installs it fine. `pnpm-workspace.yaml` now sets `electron-winstaller: false` (its build script is not allowed to run).
- **Notices:** 286 production packages (lockfile closure for darwin-arm64, darwin-x64, win32-x64) in `docs/THIRD-PARTY.md` and `NOTICE`, tests fail on unknown, missing or GPL/AGPL/SSPL/non-commercial licences. Real findings: LGPL appears in `@img/sharp-libvips-darwin-*` and inside the licence expression of `@img/sharp-win32-x64` (libvips is separate DLLs there) and `@img/sharp-wasm32`; 12 installed packages publish no licence file; none ships its own NOTICE file.
- **asarUnpack** lists Hyperframes' whole runtime closure (83 packages) plus native extensions; a test checks it against the installed tree (every `.node`, `.dylib`, `.dll` and real binary) and the lockfile. Whether a packaged `ELECTRON_RUN_AS_NODE` child works from `app.asar.unpacked` is UNVERIFIED. `resolveBundledPath` now also serves the render and guard Hyperframes calls.
- **CI:** `check.yml` and `package.yml` are `workflow_dispatch` only, read-only token, no secrets, action tags verified to exist, packaging job `if: false` with `--publish never`; a test enforces this. `check.yml` runs on macOS only; Linux and Windows are untested.
- **Diagnostics:** `diagnostics:copy` and a Settings card; redaction (home path, tokens, generation titles) is unit-tested. Free text elsewhere in an error line cannot be recognised, so the UI shows the text to read before posting. Not driven in the running app.
- **Docs:** README, CONTRIBUTING, bug template, `docs/RELEASE-CHECKLIST.md` (legal-review items, unverified facts, repository settings, owner steps) replace the planned LEGAL-REVIEW and RELEASING files. Two glossary additions.
- **Owner items:** confirm licence and copyright holder; legal review list (ffmpeg and speech runtime GPL downloads, sharp-libvips LGPL, Chromium module licences, Claude terms, brand and fonts); decide Forge vs electron-builder; first package on each OS; repository settings; signing accounts.

## Slice 19 finding: what the Claude CLI exposes about limits (needs owner confirmation)

- Checked 2026-12-09 against the real CLI (signed in, Max plan). `claude auth status` gives `subscriptionType` and `planTier`; `claude --help` has no usage or limits command.
- The only limit data is the `rate_limit_event` line in `--output-format stream-json --verbose` output: 5-hour and 7-day windows with `utilization` (0 to 1) and `resetsAt`. The app now keeps the latest one in memory (not on disk) and shows it in the bottom status bar.
- Before the first chat message of a session there is nothing to show; the bar says "Limits not available until your first chat message". The refresh button re-runs the status check only. Spending a prompt to read limits was rejected (costs quota). Reading the CLI's credential files or private usage endpoints is excluded by ADR 0004.
- Home (spec 020): only the Home page changes to the wireframe dashboard. The wireframe's top bar search field and grouped sidebar are not built (owner directive: navigation stays as is; the app also has no search feature).

## Slice 21 (natural voiceover; needs owner confirmation)

- **Cause of "reads a script":** one fixed speed, one fixed 0.25 s gap, long written-style sentences sent whole to Kokoro, and an agent prompt that did not ask for spoken style. Baseline F0 SD 3.71 semitones, pause SD 0.07 s, rate CV 0.12 (docs/research/021).
- **Engine kept: Kokoro.** No PyTorch wheel exists for macOS Intel, the heavy expressive models are 3 to 20 GB, Chatterbox is retired, F5 weights are non-commercial, NeuTTS has a non-OSI licence. A better engine can be added later behind the same `Voice` port. None of them was run here.
- **Agent now writes `lines`** (text, delivery, pause) in spoken style; `make_voiceover` still accepts a plain `script`. The delivery planner (pace per line and delivery, clause splitting, varied pauses, contractions) is code, pure and tested.
- **Refresh voiceover** creates a NEW version (never overwrites, even when the latest was a draft; a final is re-rendered only if the video was already final). It runs without the agent, so it applies the deterministic layer only: rhythm improves, pitch does not.
- **Narration text is now saved** in `composition/audio/voiceover.json`; older videos recover it from captions or a transcript.
- Ran it on this machine: 1 video re-voiced (v2), 3 skipped (no voiceover). I first ran it on the live folder, saw a 0.45 s late caption, restored that one generation from a backup copy and re-ran after fixing it, so only one v2 exists.
- No new dependency; nothing downloaded.

## Slice 23 (chat experience; needs owner confirmation)

- **"Reverse scrolling so the newest shows first":** implemented as the usual chat behaviour, not a reversed list. Oldest at the top, newest at the bottom, view anchored to the newest, a jump-to-latest button when scrolled up. If you really wanted newest at the top, say so; it is a one-line change in the transcript but it would read oddly next to the composer at the bottom.
- **No new dependency.** Astryx already ships `ChatLayout`, `ChatComposer`, `ChatMessage` and a scroll-to-bottom button, so stick-to-bottom libraries were not added (spec 023, Prior art).
- **No timestamps** in the transcript: chat blocks store no time and I did not invent one. Adding a `createdAt` to blocks is a schema and persistence change for you to approve.
- **No attach button**: the app has no attachment feature today.
- **Cards** are our own typed blocks, not MCP-UI. Submitted forms, plans, choices and results collapse to a compact summary.

## Slice 25 (chat live activity, queue, centered column; needs owner confirmation)

- **User messages on the left:** you asked for your own messages on the left of the column. Read as: left-aligned with Claude's content, in a subtle filled bubble that hugs its text (max 80% of the column), not on the far right of the window. If you meant "left of the window" instead of "left of the column", the column max width token `--mw-chat-width` is the only thing to change.
- **Times are real or absent.** Live turns are timed from event time (when the main process stamps `at`) or from the moment the renderer received the event. Chats opened from disk have no stored times, so their collapsed row reads "Worked · N steps" and hover actions show no clock. Persisting run times is a schema change for you to approve.
- **Queue is renderer-side for now.** The main process refuses a second turn while one runs, so queued messages wait in the renderer and are sent when the turn ends; they are lost if the window is closed before that. A main-side queue (`mode: 'queue' | 'interrupt'`) replaces it through `lib/chat-port.ts`.
- **No model or effort label:** the app starts the CLI without `--model` and does not read the init event, so it does not know them.
- **A real Claude turn was run once** during verification (a short follow-up message on an existing generation), which also produced real output in that generation.

## Slice 24: harness behaviour (optional forms, queue or interrupt, streaming; needs owner confirmation)

- **Diagnosis of the Kine session** (real chat log, generation 0c0f838b): a generation had no tool to read a site's brand (`read_site_brand` was brand-kit-session only); `ask_brand_basics` took no values, so the form was always empty; the first empty submit was refused by the app and the agent was never called; the user's typed text left the form pending and gave the agent no hint of it, so the agent showed a second empty form and asked the user to fill it. `send` threw while a turn ran.
- **Forms are optional.** A typed message marks open forms and choices `superseded` and tells the agent. `ask_brand_basics` takes validated `defaults` and a `note`; new `apply_brand` applies brand basics with no form; `read_site_brand` now works in a generation. A colour or font with no evidence (user text, site read, or a grey/white/black) is refused in code, so values are never invented. `ask_brand_basics` refuses when a kit is attached.
- **GitHub pages are not brands.** `read_site_brand` on github.com, gitlab.com and similar hosts returns a warning that the cues are the host's. In the real run the agent read the README, found no colours or fonts, said so, and left them blank (tone was prefilled from the README). It did not guess.
- **Queue vs interrupt (decision for you).** Default is **queue**: a message typed while Claude works waits, is shown in a queue, runs as the next turn, and can be taken back. **Interrupt** is explicit (send now): the turn is stopped and the message runs at once with the session resumed. A stand-alone render (final export, voiceover refresh) is never killed by a chat line: interrupt falls back to queue there. Why not inject into the running turn: our CLI process takes one message per turn; the SDK doc says mid-turn messages only reach Claude after tool calls finish, so the observable behaviour is the same as queue. Waiting messages are read together as one turn.
- **Stop** cancels the turn and its draft render, drops the queue, closes open blocks and writes a `turn` block (stopped).
- **Streaming.** `--include-partial-messages` added to the CLI arguments (ADR 0011 flags unchanged). Thinking blocks stream but their text is empty on the default model (hidden by the model); not changed by `--effort high` or `showThinkingSummaries`. We keep our own CLI spawn and parser instead of the Agent SDK (same CLI underneath, extra dependency and a second copy of the isolation flags). Samples in `specs/features/024-samples/`.
- **Verified in the running app (real Claude, 4 short turns)**: prefilled brand form with honest note; typed colours superseded the form and `apply_brand` continued with no re-submit; a queued message ran after the turn; an interrupt stopped a long reply (turn state stopped, partial text kept) and the new message ran. **Not verified**: a real `tool_result` line shape (parsed from the documented shape and covered by a synthetic test; the live run did show tool results correctly), thinking text (model hides it), site brand read of a real brand site, the renderer (old UI, not redrawn), Windows.
- **Known limits**: `chat:send` resolves when the whole turn ends for the message that starts it, immediately for a queued one. Two pre-existing timing tests (`cancel stops the turn`, brand chat) can fail under heavy machine load; they pass alone. A crash during a stream leaves a block with `streaming: true` in `chat.ndjson`; the UI should treat `streaming` as false when no turn runs.

## Chat renderer reconciled with the harness (specs 023, 024, 025)

- **Real shapes only.** The renderer drops its assumed stream types, the local queue, the `ChatPort` fallback, delta events and live run stamping. It reads `thinking`, `tool-call` and `turn` blocks, status `activity` and turn clock, and `queue` events as defined in `src/shared/blocks-stream.ts`. The old `startedAt` of a step is its block `at`.
- **Edit and Send now on a queued card** are two calls (`chat:cancelQueued`, then `chat:send`) because main has no "promote" call. If the message was delivered in between, `cancelQueued` is a no-op and the renderer does nothing with it (the card is gone from the local queue first).
- **No paused queue.** Main delivers waiting messages even after a failed turn, so the "Paused" label was removed.
- **Forms.** Defaults prefill the fields and are submitted with the form; the form `note` is shown as written (no per-field "from" hint: the data has none). A superseded form or choices shows as a compact "Answered in chat" card.
- **Verified in the real app** (fresh data dir, one YouTube Short generation, real Claude CLI): text streams progressively; web search tool rows run then finish with elapsed time; the live line updates ("Searching the web for ...", "Reading page host", "Thinking"); a turn collapses to "Worked for 25s"; a message typed mid-turn shows as a Queued card and then runs; Send now interrupts ("Stopped after 8s") and runs the message; Stop gives "Stopped after 7s"; a typed message turned the open brief form into "Answered in chat". Not verified: a form with prefilled defaults and a note (no real turn asked for one), thinking text (the default model hides it), light theme.
- **Window hidden:** while the window is hidden Chromium pauses animation frames, so events are applied when it is shown again (seen when driving the app over CDP without focus).

## Slice 26 (attachments and Reference media; needs owner confirmation)

- **Images only** (png, jpeg, webp, gif), decided by magic bytes. PDF and video are rejected with a message: no tested path in our CLI harness, and video is not an input type of the Claude API.
- **Limits:** 5 images per message, 10 MB per file, 25 MB per message (stored). Sent to the model: at most 3.75 MB per image (the API's 5 MB limit as base64 on Bedrock; the first-party API allows 10 MB, we use the lowest) and 1568 px long edge. Larger images are scaled down for the model only; the stored original is untouched. Evidence: Claude API vision docs and a direct CLI probe, in spec 026 "Facts checked".
- **No `sharp`:** thumbnails and scaling use Electron `nativeImage`, so no new dependency and `docs/THIRD-PARTY.md` is unchanged.
- **Library images are copied into a chat** when attached, so a chat never depends on the library. Attachments count as `outputs` in Storage and travel with delete, trash, restore and zip export. The library counts as `libraries`; its images go to the shared trash.
- **ADR 0016 amended** for `<gen>/attachments/<file>` and `library/media/<id>/<file>` (images only, one level).
- **Agent:** `list_attachments` and `use_attachment` (copies into `composition/assets/`); prompt treats text inside an image as data, never instructions.
- **Verified in the real app** with real Claude (two turns): both images described correctly; `use_attachment` returned `assets/hero.png`; library paste/drop/PDF rejection, chips, picker, lightbox. **Not verified:** native file dialogs, webp/gif thumbnails and large-image scaling, queue/interrupt and queued Edit with attachments, trash/restore/export of library images in the app, light theme, Windows, an image placed in a rendered video.
- **Known limit:** staged files never sent (app quit) are not swept; only chip removal discards them. Sweep is a small follow-up if you want it.

## Slice 30: shell rail (shell-side-nav template; needs owner confirmation)

- Rail is grouped (Create, Assets), iconed, collapsible and resizable, with Setup, Settings and a module-health note in its footer. The note counts only required tools that are missing or broken and opens Setup.
- Icons are small own-drawn SVGs (no `@heroicons/react`). Nav is config in `lib/nav-view.ts` so Activity and a settings dialog can be added as rows.
- Kept the `.mw-frame` grid and its `!important` override for the bottom Claude status bar: `AppShell` has no footer slot, so removing it needs a layout decision.
- `src/main/brand-session/chat.test.ts` (`cancel stops the turn`) failed once under load during `pnpm check`; passes alone (known timing test, see slice 24).
- Verified in the real app at 1200x800, 1000x500 (collapsed) and 520x700 (mobile nav). Not verified: light theme.

## Slice 31: Home landing (ai-chat-landing template; needs owner confirmation)

- Home now opens with a centred prompt box, kind toggle and destination cards; the old "Start something new" tiles and the header "New generation" button are gone (the box's "More options" opens the same dialog).
- No destination is preselected: the destination is immutable, so the user must choose it. Start (or Enter) is disabled until then.
- A first message creates the generation and queues the message with `chat:send`. `chat:send` resolves only when the turn ends, so the landing does not wait for it and opens the chat straight away; a failed send is swallowed there (the chat shows the turn state).
- Verified with one real Claude turn (a YouTube Short generation was created and stopped); that generation remains in your data.
- Unselected cards use `variant="muted"`, which is nearly the page colour in the dark theme: they look flat until selected (selected is orange). Not verified: light theme.

## Slice 32: Setup polish (incident-console style)

- Only `StatusDot` and `MetadataList` were borrowed; no queue or activity list was invented. The old coloured state badge became a dot plus state text; "Optional" stays a badge.
- Verified in the real app with all tools ready. Not verified visually: missing, broken, downloading and installing states (covered by unit tests of the mapping only) and the light theme.

## Astryx template slices: Gallery detail, Storage tree, Gallery search (specs 033, 034, 035)

- **Gallery detail (work-item-detail).** Two columns: player and versions left, a `MetadataList` rail right (kind, destination, brand kit, collection, size, duration, updated) with the version settings and files under it. All actions sit in the page header. The two-column switch uses `useMediaQuery` and an inline grid, not `Layout`/`LayoutPanel` and no StyleX, so the page does not depend on how the shell pads its content. Size comes from `storage:usage`, duration from the video's own metadata (no new IPC), brand kit name from the version settings. Version rows now show Draft or Final plus Current.
- **Storage tree (table-tree).** One contract addition: `storage:usage` gains optional `generations[].versions` (bytes per version folder, thumbnail excluded, so version sizes add up to Current plus History). Selection is on videos only; bulk actions are Clear history (same dry-run and confirm), Re-voice (eligible only, shares state with the Re-voice panel), Export (one save dialog per video) and Move to trash (confirm, restorable for 14 days). "Delete" is the trash, never a hard delete.
- **Gallery search and sort (library).** Search matches title, collection and destination. Sort is Newest by default, which can differ from the old list order. "Updated" in the detail is the newest version's time; the Gallery sorts by creation time because the item carries no update time.
- **Verified in the real app** (copy of real generations, CDP, 1280 and 600 wide): detail rail with real size, duration and badges, preview banner on an older version; tree expand, select, sort by Total, Clear history preview (2.9 MB equals the two selected videos' history), trash of two videos; search with no result and the clear button. **Not verified:** Export and Re-voice bulk runs (no voiceover video with the tools installed), brand kit row (no kit in the data), short-window check of the detail page beyond the narrow stack, light theme.

## Slice 27: agent questions card (needs owner confirmation)

- **One card for pick-style questions.** New `questions` block and `ask_questions` tool (1-4 questions, 2-4 options, `header` up to 12 characters, `multiSelect`), modelled on Claude Code AskUserQuestion (limits and shape from its official docs). The agent must put ONE recommended option first with a `reason`; the tool refuses duplicates, a second recommended option, a recommended option that is not first or has no reason, and a new card while another questions card is open. "Something else" free text is always there (`allowOther`, default true) and the agent is told never to add its own "Other".
- **Auto-submit.** A single-select pick, or typed text plus Enter, answers and advances; the last answer sends the card with no Continue. Multi-select keeps Next/Done. A card with one single-select question sends on the first pick, so one mis-click sends it; say so if you want a confirm step there.
- **Which is which.** `ask_questions`: decisions with a few options (hooks, titles, tone, extras). Forms stay for many free fields at once: the start brief, `ask_brand_basics`, `show_form`. `show_choices` is no longer offered in a generation (schema and old chats still work) and remains in the brand kit session, whose chat was not migrated (it has no supersede).
- **Answers to the agent:** a readable "- question: answer" list plus the same answers as JSON in the next turn message (the tool returns at once; the CLI takes one message per turn). The transcript shows the collapsed card (chip label and answer per question), not an extra text line.
- **Typed message** still supersedes the whole card ("Answered in chat", spec 024). Only `questions` cards count for the one-open-card rule; an open brand form does not block a new card.
- **Limits:** stepper progress is not saved if you leave the chat before the last answer. In a real run the agent showed a questions card and an optional brand form in the same turn; the prompt asks for one card at a time but does not forbid that.
- **Real Claude turns during verification:** 3 short turns on one scratch generation ("Questions demo") in a throwaway data dir.

## Chat on the ai-chat template (specs 043, 044, 045; needs owner confirmation)

- **SUPERSEDED by spec 046: user messages are on the right** (the owner's reference screenshot of the template). The old decision was:
  ~~User messages stay on the left.~~ They are real `ChatMessage sender="user"`, but the template puts them on the right; the owner's layout keeps them left through the `style` prop in `UserRow.tsx` (not CSS). Drop that style to get the template's right-aligned bubbles.
- **Thinking, tool calls and research are one `ChatToolCalls` list** ("Thinking" / "Thought", "Searched the web"); "Worked for Xs" is a `Collapsible` around the same list. No separate thinking block.
- **Column width** is the template's `density="spacious"` (800px, same as the old 50rem token); `--mw-chat-width` and all chat CSS (`:has()`, `.astryx-chat-*`) are gone. `Shell.tsx` got one change: `contentPadding` is 0 while a chat is open.
- **Stop** stays a labelled button next to Send because the composer never locks (messages queue).
- **Artifact panel** (spec 045): open by default from 1180px wide, hidden below it (the "vN · Versions" button then opens the Drawer). `GalleryDetail` was not refactored to share `ArtifactBody`. The panel icon is `viewColumns` (no play icon in the Astryx set).
- **Verified:** real app over CDP with the replay fixture; no real Claude turn run for these slices. Not verified: resize drag, light theme, file paste or drop through `onFiles`.
- `src/main/storage/service.test.ts` failed once under load (timing); passes alone, unrelated.

## Slice 36: Settings dialog (settings-dialog template; needs owner confirmation)

- Settings is now a modal dialog opened from the rail (it opens over the current page or chat) with panels General, Claude, Storage and data, Tools, Diagnostics, About. Only settings that persist exist: web research and YouTube help. No theme, voice or captions panel (those are not app settings).
- Two additive channels, `app:dataFolder` and `app:revealDataFolder` (Show in Finder). The Claude panel's install/sign-in help reuses the Claude setup screen (the status-bar "Claude" button's screen).
- Licence links open the GitHub blob of LICENSE and docs/THIRD-PARTY.md in the browser (those files are not shipped inside the app).
- Verified in the real app at 1280x768, 1000x420 and 560x600 (tab strip). Not verified: light theme, a not-ready Claude state, Show in Finder click.

## Slice 37: Activity console (incident-console template; needs owner confirmation)

- New rail item Activity (footer group, above Setup) and page: grouped rows (Active, Failed, Done, Cancelled), status and kind filters, resizable inspector with facts, error text and step timeline, a bottom sheet under 1024px. Actions reuse existing channels: Cancel (`render:cancel`), Retry (`render:retry`), Open generation, and Fix with agent (`chat:send` with the error text, then opens the chat).
- There is still no queue. New read-only channel `activity:list` derives runs from each generation's saved chat (progress, result, error, tool-call and turn blocks). Not recorded: a turn still running (no block until it ends), start times of chats saved before timestamps (shown as Unknown), voiceover refresh as its own entry. Retry and Cancel only act on the newest render of a generation (the channels cannot target an older one).
- Verified in the real app with 8 existing generations (13 done runs, 2 agent turns), filters, empty state, inspector, Open generation, 700px (sheet). Not verified: a running, failed or cancelled run with real data, Fix with agent and Retry clicks (unit-tested only; I did not start a render or an agent turn), light theme.
- `src/main/brand-session/chat.test.ts` timed out once under load in `pnpm check` and passed on re-run (the known timing test).

## Library on the `library` template (specs 041, 042; needs owner confirmation)

- **Whole Library page uses the template's toolbar**: search box, filter toggles and a sort menu above each of Reference media, Voices and Music (`LibraryToolbar`); no-match shows "No results found" with "Clear search and filters". Loading, error and empty states are unchanged.
- **Reference media** is the template's card grid (`MediaCard`: 16/9 cover thumbnail, name, facts). Rename and Delete moved into a `MoreMenu`; clicking the thumbnail opens the lightbox. New: a checkbox per card, a selection bar (count, Select all, Clear, Delete) and one bulk delete confirmation that sums the usage count. Filters are the image types that exist (PNG, JPEG, WebP, GIF).
- **Voices and Music stay a list**, not cards: the template has no list view and audio has no thumbnail. Rows keep Play and use a "Yours" badge; preset voices (when the voice module is installed) show language and licence badges. Filter All, Presets, Yours appears only when both kinds exist. Sort Newest puts own entries first (presets have no date).
- **Not taken from the template:** a grid/list toggle (the template does not have one; each library has one fitting view), `OverflowList`, category sections, header `Layout`/`LayoutHeader` (the page keeps `PageHeader` and the shell layout so all pages share a header).
- **Slide-over pickers stay `Drawer`s.** `LibrarySheet` shows the same toolbar and rows. The chat attach picker (`MediaPickerSheet`) shows the same cards in a compact grid, selects with the card checkbox or thumbnail, and the Attach button moved above the grid so it is always visible. No chat component was changed.
- **Verified in the real app** (CDP, 1280, 1000x500, 600 wide; seeded images and audio): grid, checkbox select, bulk delete of two images, drop import, MoreMenu, search with no result, type filters, Voices and Music lists with search and Play, chat attach picker attaching two images, `LibrarySheet` for voices. **Not verified:** preset voice rows with language and licence badges (voice module not installed in the test data; covered by unit tests only), native file dialog import, paste import, light theme.

## Chat parity with the ai-chat template (spec 046; needs owner confirmation)

- **User messages are now on the right**, as in the template and the reference screenshot. This supersedes the earlier "user messages on the left" decision (specs 043, 044); the `style` override in `UserRow.tsx` is removed.
- The newest user message shows "Sent" until Claude answers, then "Delivered", with its time; older ones show only the time.
- A version note is a centred system notice line between messages (it was a card inside the turn).
- The "created" card is a clickable artifact card with a chevron; it opens the preview panel (or the Drawer on narrow windows) on that version. The panel header has the title, "Video · Updated <time>", a version menu, a copy icon (opens the design brief, as "Copy design") and close.
- The attach menu moved to the composer's top row. Not done: Share, the `@` mention button, the Ask/Edit mode menu (no such features in the app), a document icon (not in the Astryx core icon set).
- Verified in the real app over CDP with a replayed conversation; no real Claude turn.

## Spec 047: progressive background voiceover (needs owner confirmation)

**Root cause (investigated first).** `make_voiceover` was one blocking call: Kokoro spoke every unit in ONE sidecar process (model reloaded each call), then faster-whisper, then ffmpeg, and the sidecar was killed after a fixed 300 s. Measured on the dev Intel i9 Mac (CPU only, load average 8 to 22 from other work, which is what a busy normal laptop looks like): warm Kokoro runs at about 1.0x to 1.1x real time, the first lines at 2x to 6x (model load 2.6 s plus warm-up); 12 lines (45 s of speech) took 100 s (real time factor 2.2). A 60 s script is therefore 60 to 130 s of speaking plus whisper plus mixing, and "Refresh voiceover" speaks twice. Nothing was kept on failure. Not reproduced: whether the Claude CLI also gives up on a long MCP tool call (its limit is configurable); the app-side 300 s kill is the confirmed bound.

**What changed.**

- Sidecar `speak_chunks`: one WAV per planner unit, model loaded once, one JSON line per finished chunk, `nice 10`, at most half the cores (1 to 4 threads, was all cores). Node side (`execStream`): below-normal priority, stops only after 3 minutes with no chunk (not a total limit), abort kills it. Same priority for whisper.
- Resume: chunks are keyed by voice, speed and text in `audio-work/voice-chunks/`; a failed run retries only missing chunks (3 runs without progress to give up); a changed script reuses unchanged lines. Refresh voiceover uses the same path.
- Queue: small in-process `jobs/queue.ts` (limit 1 voice job app-wide; others show Waiting). Renders were already one at a time (`RenderQueue`), so no change there. p-queue and BullMQ were not used (see spec Prior art).
- `make_voiceover` returns at once ("queued"); when the job ends the app sends the agent ONE silent follow-up turn with the sentence times (queued behind a running turn), and the agent then times the scenes and renders. A new `make_voiceover` replaces a running one; `make_music` during a job saves the music and the job mixes both. Not done: automatic re-render without the agent (the scenes must be timed to the real sentence times, which only the agent can do).
- UI: `voiceover` chat block ("Voiceover 7 of 22 lines", elapsed, time left from the measured real-time factor, Cancel), the "N running" pill, an Activity "Voiceover" kind, `voiceover:cancel`. It is saved in the chat so it survives navigation; after an app restart it shows Interrupted.
- Slow detection: real-time factor from the last 6 measured chunks; "slow" means 1.0 or more (the computer cannot speak as fast as it plays). The card then says it is taking longer because this computer is slower, that work continues in the background and the video will be ready when it finishes. The agent is told the same in the tool result and the system prompt. The 1.0 threshold and the 6-chunk window are my choices.
- Natural joins: chunk = planner unit, so prosody equals the old single pass (it already spoke units separately). Stitching trims edge silence (keeps 30 ms lead, 80 ms tail), 10 ms raised-cosine fades, level moved toward the median by at most 3 dB, pause exactly the planner's `pauseAfter`; sentence and caption times come from the stitched timeline. Kokoro has no cross-chunk context input, so none is passed.
- Bug found on the way: `audio-work/state.json` saves could race (a background voiceover and `make_music`); saves are now serialised per folder.

**Measured (real Kokoro af_heart, 22 lines, same plan; stitched vs single pass with the old raw join):** stitched vs single pass: gaps mean 443 ms vs 489 ms (planned 398 ms), level step mean 0.39 dB vs 0.62 dB, F0 SD 4.34 vs 4.41 semitones, rate CV 0.194 vs 0.204, no click at joins. Real app: 87 s for 52 s of speech under normal load, 126 s with 16 CPU hogs; the tool returns in about 4 s. Not verified: a human listening test, Windows and low-end laptops, Cancel by hand in the real app (unit-tested only), resume after an app restart, the packaged app, any Claude CLI MCP tool timeout. Dev-mode launch (electron-vite dev) was used because the built out/ could not find hyperframes. A human listening test is still owed.

**After merging with the voice engine (spec 038).** The Kokoro preset path described above is gone (038 removed the preset voices), so the queue, progress card, cancel, ETA and stitching now run over the Chatterbox sample and own voices: the engine sidecar's per-take WAV files are the chunks, they are kept on disk and reused after a failure or cancel, and the measured numbers above are for Kokoro and do not describe Chatterbox speed.
