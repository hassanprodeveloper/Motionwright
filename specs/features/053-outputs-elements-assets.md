---
id: 053
title: Outputs, element library, @-mentions, gallery, collections, storage, activity
status: draft # draft | approved | in-progress | done
---

## Goal

Everything a session makes is an output with versions the user can browse, export, roll back and group; everything the user uploads is an element they can `@`-mention in the prompt box and tools can use; storage, trash and activity stay under the user's control (PRD R7, R8; ADR 0002, 0009, 0016, 0023, 0024; kernel v2 in `docs/BUILD-PLAN.md`).

## User stories

- As a creator, I want every thumbnail, logo, video and voiceover from all my chats in one Gallery, so I can find, export, rename or delete them.
- As a creator, I want to roll an output back to an earlier version and undo that from the trash.
- As a creator, I want to group outputs into collections (a channel, a campaign).
- As a creator, I want to upload my logo, photos, fonts, voice and music once and type `@Logo` in any chat to use them.
- As a creator, I want to see what takes disk space, empty the trash and export all my data.
- As a creator, I want a log of what the agent and the queue did, per chat.

## Acceptance criteria

Tests are `*.pending.test.ts(x)` named after these ids, with tmp data folders and fake clocks/ids (`src/main/assets/test-kit.ts`).

**Output store** (`src/main/outputs/store.ts`, kernel `OutputStore`)

- [ ] AC-1 `create` copies the first `files` into `<data>/sessions/<sid>/outputs/<oid>/v1/` (source untouched) and `output.json` parses `Output`; `files` are `v1/<name>`; there is never an output without a version.
- [ ] AC-2 A revision adds `v<n+1>`, makes it current, keeps older versions, saves meta (width, height, seconds, note, `source`), moves `updatedAt`.
- [ ] AC-3 `get` reads one (unknown → undefined); `list(sid)` one session, `list()` all, newest `updatedAt` first; a corrupt `output.json` is skipped.
- [ ] AC-4 `rollback` makes an older version current and moves newer folders to one `versions` trash item; numbers are never reused; current/unknown target → plain error.
- [ ] AC-5 `absolutePath` stays inside the output folder; `..`, `.`, absolute, drive, backslash and empty paths throw.
- [ ] AC-6 A failed `create` or `addVersion` (missing source) leaves no folder and the output unchanged.

**Gallery** (`src/main/outputs/{gallery,export,service}.ts`)

- [ ] AC-7 Gallery cards list outputs across sessions newest first with session title ("Untitled chat" if gone), version count, current version and an `app-media://output/…` preview (image main file, pdf first png, video `thumb.jpg`, none for audio/brand kit). W7 makes video thumbnails with one ffmpeg frame (`modulePath('ffmpeg')`), once; no ffmpeg or a failed run → no preview, never an error.
- [ ] AC-8 Filter by kind, collection, session and search (title or session title, case-insensitive); fields combine.
- [ ] AC-9 Rename trims; empty or > 80 characters is refused.
- [ ] AC-10 Export suggests `<safe title> <vN>.<ext>` and copies the current or chosen version; several files go to a new `<title> <vN>/` folder; cancel → `{saved:false}`; unknown version → error.
- [ ] AC-11 Delete moves the output folder to the trash and returns a trash id; restore brings the same card back.
- [ ] AC-12 Delete and rollback are refused while the session is busy ("Wait for the current work to finish…"). Busy = a turn runs or any job of the session is queued/running — stricter than the `working` status (turn or waited job), because an unwaited job can still add a version.
- [ ] AC-13 Rollback marks the removed versions' chat `output` blocks `removed`; restoring that trash item re-adopts the versions (highest current) and unmarks them.
- [ ] AC-50 Rolling back a `brand-kit` output, and restoring its trashed versions, calls W5's `restoreKit` so `<data>/kits/<id>.json` matches the new current version; other kinds do not.

**Collections** (`src/main/outputs/collections.ts`)

- [ ] AC-14 Create, list (by name, item count, ≤ 4 covers), rename; names trimmed, unique ignoring case, ≤ 60; at most 50.
- [ ] AC-15 Outputs join/leave collections through `Output.collectionIds`; one output in several; adding twice is a no-op.
- [ ] AC-16 Delete with `keep` (outputs only leave) or `trash` (outputs go too); restoring the one trash item brings collection, outputs and membership back.

**Elements** (`src/main/elements/**`, `src/shared/assets/element-search.ts`)

- [ ] AC-17 Import (dialog or dropped bytes) copies into `<data>/library/<kind>/<id>/<file>` with `element.json`; name from the file name; `url` is `app-media://element/…`; cancel adds nothing.
- [ ] AC-18 Per-kind rules (`IMPORT_RULES`): extension, size, bytes sniffed for images/logos/fonts, svg without `<script>`, audio probed (has audio, ≤ 15 min voice / 20 min music); refusals come back in `rejected` with a reason, never thrown.
- [ ] AC-19 List by kind newest first; `get` by id (unknown → undefined).
- [ ] AC-20 `searchElements`: exact > prefix > word prefix > substring > tag, case-insensitive, kind filter, `limit` (default 8); empty query → newest.
- [ ] AC-21 Rename (1–60, trimmed); tags trimmed, de-duplicated ignoring case, ≤ 10.
- [ ] AC-22 Usage = number of sent messages that mention the element, read from W4 `mentionCounts()` (absent = 0).
- [ ] AC-23 Delete moves the element to the trash; it no longer resolves; restore brings it back.
- [ ] AC-24 Pin an output version as an element (source `output`, name = title); pdf, brand kit and unfitting kinds refused.
- [ ] AC-25 `ElementLibrary` (kernel `ElementResolver` + extras): `resolve(ref)` returns the absolute path, `get` the record; missing or wrong kind → `ElementNotFound` with a plain message; `search` ranks library and pack elements by kind; `resolveMentions` keeps order and drops repeats.
- [ ] AC-26 `findByName`: one exact match → found; several → ambiguous (ask the user); none → missing with ≤ 3 suggestions.
- [ ] AC-48 `resolveInput` (W1): image ids → model images in order; mentions → a `<references>` block with name, kind and id (no paths, never model images); a gone element throws its plain message.
- [ ] AC-51 Installed voice-pack samples are `voice` elements (`pack-<id>`, source `pack`, `app-media://voice-sample/<id>`), listed and resolved with the library; `seconds` from the WAV header (pure parser, no ffprobe), `bytes` from the file; rename, tags and delete refuse them. Their `file` (`tools:voice-pack/…`) is the one exception to "inside the data folder" and is never served by the `element` host.

**Attachments** (`src/main/assets/attachments/**`)

- [ ] AC-27 Staged images live in `<data>/sessions/<sid>/attachments/` (file, thumb, record), type sniffed from bytes; PDF and non-images refused with a reason.
- [ ] AC-28 `resolve(ids)` keeps order; repeats, > 5 images, > 25 MB together, or gone ids → plain errors.
- [ ] AC-29 Discard removes an unsent image; a sent one stays.
- [ ] AC-30 Promote an attachment to an `image` element (given name or file name).
- [ ] AC-31 Attach image/logo elements to a message (source `library`, element id kept); other kinds rejected ("only images").
- [ ] AC-32 `modelImages` returns base64 copies within the model limits, in order.
- [ ] AC-53 `src/shared/attachments.ts` keeps every `AttachmentRef` field name (no rename; `libraryId` holds the element id of a `library` attachment, `file`/`thumb` are `attachments/<name>` inside the session folder); `attachmentUrl(generationId, …)` is dropped and `attachmentMediaUrl(sessionId, ref.file | ref.thumb)` replaces it.

**Trash, storage, activity, media** (`src/main/assets/{trash,storage,activity,media}/**`)

- [ ] AC-33 One trash (kernel `Trash` + `putMany`, `list`, `drop`, `sweep`): put (kind, title, bytes, 14-day expiry; unknown kind refused; kinds `session`, `output`, `versions`, `element`, `collection`, `brand-kit`), several folders as one item, restore to origin (refused if it exists) then the kind's `onRestore` hook (restored path + meta), drop one/all with dry run, `empty()`, sweep expired; the Storage page sees the same trash and usage re-measures after emptying. W7 owns session restore: a `session` folder W4 put in comes back and `sessionsChanged` is pushed (`registerSessionRestore`).
- [ ] AC-34 `classify`: current version → outputs, older → history, session files → sessions, attachments, library, trash, `tools/<id>` → modules, else other.
- [ ] AC-35 Usage tree session → output → version with bytes and titles; categories and modules summed; cached 60 s unless `fresh`.
- [ ] AC-36 Export zips `settings.json` + `data/` without trash, `.render` and `tools/`, via `.partial` then rename; progress counting → done; cancel in dialog → `{saved:false}`.
- [ ] AC-37 Activity: one run per turn (tool calls as steps, end state, last error) and per job (lane, step, progress); a turn in progress is `running`; newest first, ≤ 200; filter by session.
- [ ] AC-38 `app-media://output|element|attachment/…` URLs (ADR 0024) are built encoded and resolve only inside their jail (no records, `..`, non-UUIDs incl. `pack-…` element ids, other extensions, symlinks out).

**Renderer** (props-only components; pure view-models)

- [ ] AC-39 The `@` search source (Astryx `SearchSource`) ranks the current library with `searchElements` on every call (new imports show at once); bootstrap = newest 8; items carry the element.
- [ ] AC-40 `mentionTrigger` for Astryx `ChatComposerInput`: `@`, multi-word names, "Elements" menu, "No elements match"; selecting reports the `Mention` and inserts an `@Name` badge token; `deserialize` restores known names only. Caret, popover and keyboard (Up/Down/Enter/Escape) are Astryx's.
- [ ] AC-41 One mention per element, ≤ 10; mentions whose `@Name` left the text are dropped.
- [ ] AC-42 `MentionItem` row shows the kind icon, name and kind label.
- [ ] AC-43 Gallery: kind chips with counts, card subtitle, title rule, delete and rollback prompts, filtered vs empty state; page shows cards.
- [ ] AC-44 Collections: name rules, count labels, keep/trash delete choices, 50 limit; page lists or shows an empty state.
- [ ] AC-45 Library: six kind tabs with counts, `accept` per kind, import toast text, delete prompt with usage, facts and `@Name` hint; page filters by kind and explains `@` when empty.
- [ ] AC-46 Storage: tree rows biggest first, category bars with shares, trash rows with days left, disk level, byte format; page shows tree, low-disk error, export, empty trash.
- [ ] AC-47 Activity: durations, row title/status/tone, session filter options; log lists runs or "No activity yet".
- [ ] AC-52 Library Voices tab: recordings and read-only pack voices (play, `@Name` only), voice-pack install card when missing. The kept `Voice*` components are imported where Phase 0 keeps them (SetupPage also imports `VoicePackCard`); they are not moved.
- [ ] AC-49 `OutputPreview`/`previewOf` picks image, video, audio, pdf page image or a file card by file type; unknown version or output → removed.

## Design

- **UI** (`docs/UI-ASTRYX.md`): `components/gallery/` GalleryPage, GalleryCard, OutputPreview (ClickableCard, Thumbnail, SegmentedControl, Selector, TextInput, MoreMenu, EmptyState); `components/collections/` CollectionsPage (Grid, AlertDialog); `components/library/` LibraryPage (TabList, Token, FileInput drop zone); `components/storage/` StoragePage (Table tree, ProgressBar, Banner, Section); `components/activity/` ActivityLog (List, StatusDot, Collapsible); `components/mentions/` `mentionTrigger` + `MentionItem` for Astryx `ChatComposerInput` `triggers`; `components/library/voices/` (new wrappers only; kept `Voice*` components are imported in place). Components take props; hooks (`use-gallery`, `use-library`, …) fetch in Phase 1. View-models: `lib/{gallery,library,mentions,storage}/`, `components/{collections,activity}/*-view.ts`.
- **Logic:** `outputs/` store (kernel port + rename, collections, remove, adoptVersions), gallery (pure), export, thumbnail (ffmpeg frame), service, collections. `elements/` store, rules, resolve (`ElementLibrary` = kernel `ElementResolver` + `resolveMentions`, `findByName`; the instance is `ToolContext.elements`), pack-voices (read-only `pack` voice elements, `wav.ts` header parser), service (import, pin, usage), turn-input (`resolveInput` for W1). `assets/` trash (one trash for every kind, restore hooks per kind, session restore), attachments (spec 026 behaviour on sessions), storage (usage, cache, export), activity (derive from `chat.ndjson` + jobs). `src/main/media/serve-harness.ts`: `app-media` resolvers (ADR 0024). `src/main/ipc/harness/handlers/{outputs,elements}.ts`: thin channel → service maps (written now; W4's `register.ts` composes them).
- **IPC:** one `ElementId` schema (UUID or `pack-…`, `src/shared/assets/library.ts`) in every W7 contract. `contract-outputs.ts` (`outputs:*`, `collections:*`, `storage:*`, `activity:list`; events `outputs:changed`, `storage:exportProgress`); `contract-elements.ts` (`elements:*`, `attachments:*`; event `elements:changed`).
- **Data:** `<data>/sessions/<sid>/outputs/<oid>/{output.json,v<n>/}`, `<data>/sessions/<sid>/attachments/`, `<data>/library/<kind>/<id>/{element.json,<file>}`, `<data>/collections/<id>.json`, `<data>/trash/<trashId>/{trash.json,content/}`. Brand kits live in `<data>/kits/<id>.json` (W5); each change is a version of a `brand-kit` output. Schemas: kernel `outputs.ts`, `elements.ts`; new `src/shared/assets/{gallery,collections,library,storage,activity,media-url,element-search}.ts`.

## Prior art

- Reused from this repo (ported from `git show main:<path>`, not rewritten): attachment sniff/check/thumbnail (`src/main/attachments/{sniff,check,images-electron}.ts`, spec 026), audio probe and import limits (`library/{probe,import}.ts`), voice UI (kept `components/Voice*.tsx`, imported in place), zip export (`storage/export.ts`, yazl MIT, already a dependency), range serving (`media/serve.ts`), gallery export naming, storage tree view.
- Reference rules: Creative Flow MCP "resolve `@Name` before generating, ask on ambiguity, never invent" and Higgsfield `elements_*` (`docs/research/harness-apps-and-media.md` §2, §4.8) → `findByName`, `ElementNotFound`.
- Media hosts: ADR 0024 (amends 0016), same jail rules and range serving.
- **Mention picker (ADR 0018 search, 2026-12-11, GitHub API):** chosen **Astryx `ChatComposerInput` `triggers`** (`@astryxdesign/core` MIT, already a dependency; `useTriggerMenu` does `@` detection in the composer, popover at the caret, keyboard, multi-word queries, badge tokens, `SearchSource` from Typeahead). Considered: downshift `useCombobox` (MIT, 12k★, active) and react-aria (Apache-2.0, 16k★) — headless, would need a new dependency and our own caret/trigger code; @floating-ui/react (MIT) positioning only; Headless UI (MIT) and cmdk (MIT) — own input, not a trigger inside a textarea; Astryx `Typeahead` — own input; tributejs (MIT, last push 2025-01) — DOM library, not React; react-component/mentions (MIT, 113★) — antd styling. Not usable: react-mentions (repository moved, licence not confirmed by the API). W7 adds only ranking (`searchElements`) and Mention bookkeeping.

## Old code (deleted in Phase 0; port from `git show main:<path>`)

Phase 1 tasks delete nothing. Behaviour to port: `src/main/attachments/{sniff,check,store,service,images-electron}.ts` → `assets/attachments/`; `src/main/library/{probe,import}.ts` → `elements/`; `src/main/gallery/{export,thumbnail}.ts` → `outputs/`; `src/main/storage/{walk,fs,usage,usage-cache,export,trash}.ts` → `assets/storage/`, `assets/trash/`; `src/main/activity/derive.ts` → `assets/activity/`; renderer `components/{Gallery*,Collection*,Library*,Storage*,Version*}.tsx` and `lib/{gallery,storage-tree,library}-view.ts` → the new folders. Kept by Phase 0 and changed by W7 in Phase 1: `src/main/media/**` (drop generation/library/brand/brand-session hosts), `src/shared/attachments.ts`. Kept and only imported by W7 (not moved, not changed): `Voice*` renderer components (SetupPage imports `VoicePackCard`).

## Tasks (Phase 1, one commit each, `pnpm check` green)

- [ ] P1-1 feat(assets): trash store and session restore (AC-33 trash part).
- [ ] P1-2 feat(outputs): paths and output store (AC-1–6).
- [ ] P1-3 feat(outputs): gallery cards, filter and export (AC-7 pure, 8, 10).
- [ ] P1-4 feat(outputs): video thumbnailer (AC-7 thumbnail).
- [ ] P1-5 feat(outputs): output service list/get/rename/export/delete/restore with busy guard (AC-7, 9, 11, 12).
- [ ] P1-6 feat(outputs): rollback with chat marks, versions restore, kit restore (AC-13, 50).
- [ ] P1-7 feat(outputs): collections (AC-14–16).
- [ ] P1-8 feat(shared): element search and media URLs (AC-20, 38 builders).
- [ ] P1-9 feat(elements): import rules and store (AC-17–19, 21, 23).
- [ ] P1-10 feat(elements): WAV parser and pack voices (AC-51).
- [ ] P1-11 feat(elements): service, usage, pin (AC-17, 18, 22, 24, 51).
- [ ] P1-12 feat(elements): resolver and turn input (AC-25, 26, 48).
- [ ] P1-13 feat(shared): `src/shared/attachments.ts` for sessions and elements: `AttachmentRef` fields stay as they are (no rename), doc comments say session folder and element id, `attachmentUrl(generationId)` dropped for `attachmentMediaUrl`, its caller `lib/attach-view.ts` switched in the same commit (AC-53).
- [ ] P1-14 feat(assets): attachments on sessions (AC-27–32).
- [ ] P1-15 feat(assets): storage classify and usage tree (AC-34, 35 tree).
- [ ] P1-16 feat(assets): storage service: cache, trash pass-through, export (AC-33 storage part, 35 cache, 36).
- [ ] P1-17 feat(assets): activity (AC-37).
- [ ] P1-18 feat(media): `serve-harness.ts` resolvers (AC-38).
- [ ] P1-19 feat(media): wire them into `serve.ts` and remove the old hosts (ADR 0024).
- [ ] P1-20 test(ipc): handler tests for `handlers/{outputs,elements}.ts` once `register.ts` is built.
- [ ] P1-21 feat(renderer): mention source, trigger and item (AC-39–42).
- [ ] P1-22 feat(renderer): gallery page, card, output preview (AC-43, 49).
- [ ] P1-23 feat(renderer): collections page (AC-44).
- [ ] P1-24 feat(renderer): library page (AC-45).
- [ ] P1-25 feat(renderer): Voices tab importing the kept Voice* components in place; new wrappers in `components/library/voices/` (AC-52).
- [ ] P1-26 feat(renderer): storage page (AC-46).
- [ ] P1-27 feat(renderer): activity log (AC-47).
- [ ] P1-28 chore: remove the two `pending.ts` helpers (W7's own files); rename pending tests.

## Kernel change requests

All resolved (kernel v2 + review round 1): KR-1 `create` takes the first `files`; KR-2 events spread; KR-3 W7 owns `attachments.ts`; KR-4 `Trash` (with `onRestore`) and `ElementResolver` ports, `ToolContext.elements`; KR-5 `Element.seconds`. W7's `TrashStore` is assignable to the kernel `Trash` (its hook also gets the trash meta). No open requests.

## Cross-workstream requests

- **W4:** compose `outputsHandlers`/`elementsHandlers` in `register.ts`; pass `triggers={[mentionTrigger({ getElements, onPick })]}` to Astryx `ChatComposer`/`ChatComposerInput`, keep picks with `addMention`, and on send `keepMentionsInText(text)`; render `OutputPreview({ detail, versionId, size })` for output blocks with `outputs:get`; provide `markRemoved(ref, versionIds, removed)` (patch `output` blocks), `mentionCounts(): Promise<Map<elementId, number>>` (one count per sent message), `isSent(sid, attachmentId)` and `logs(sid?)` from `chat.ndjson`; delete sessions with `Trash.put(dir, { kind: 'session', title })` (W7 restores them); `chat:send` checks mentions with `ElementLibrary.resolveMentions` and images with `AttachmentService.resolve`; pages take `onOpenSession`.
- **W1:** `resolveInput = createTurnInputResolver(...)` (AC-48).
- **W3:** `JobQueue.list({ sessionId })` for activity and for `isBusy` (any queued/running job).
- **W5:** export `restoreKit(dataDir, outputs) => (output) => Promise<void>`; wiring in main: `createOutputService({ …, restoreKit: restoreKit(dataDir, outputStore) })`. Tools take `ElementRef` inputs and call `ctx.elements.resolve`; brand-kit versions list their files so export copies a folder.
- **W6:** `Probe` (ffprobe) for element import; voice/music by `ctx.elements.resolve({ id, kind: 'voice' | 'music' })` (pack voices are `pack-<id>`).
- **Main wiring (Phase 2):** `createThumbnailer({ modulePath, run })` from the kept modules service; `registerSessionRestore(trash, bus.sessionsChanged)`; W5's `trash.onRestore('brand-kit', …)` (brand kits deleted with `Trash.put(file, { kind: 'brand-kit', title })`); `createPackVoices({ toolsDir, installed })` from the kept voices module.

## Out of scope

- "Clear caches" and "Clear history" of spec 016 (dropped by lead decision; rollback + trash cover versions). Collections hold no brand kit or destination (lead decision).
- Move the data folder (ADR 0009 note), element folders/sub-collections, de-duplicating imports by hash.

## Open questions

- None.
