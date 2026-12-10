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
- [ ] AC-7 Gallery cards list outputs across sessions newest first with session title ("Untitled chat" if gone), version count, current version and an `app-media://output/…` preview (image main file, pdf first png, video `thumb.jpg`, none for audio/brand kit).
- [ ] AC-8 Filter by kind, collection, session and search (title or session title, case-insensitive); fields combine.
- [ ] AC-9 Rename trims; empty or > 80 characters is refused.
- [ ] AC-10 Export suggests `<safe title> <vN>.<ext>` and copies the current or chosen version; several files go to a new `<title> <vN>/` folder; cancel → `{saved:false}`; unknown version → error.
- [ ] AC-11 Delete moves the output folder to the trash and returns a trash id; restore brings the same card back.
- [ ] AC-12 Delete and rollback are refused while the session works ("Wait for the current work to finish…").
- [ ] AC-13 Rollback marks the removed versions' chat `output` blocks `removed`; restoring that trash item re-adopts the versions (highest current) and unmarks them.
- [ ] AC-50 Rolling back (or restoring versions of) a `brand-kit` output calls W5's `restoreKit` so `<data>/kits/<id>.json` matches the new current version; other kinds do not.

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
- [ ] AC-22 Usage = number of sent messages that mention the element.
- [ ] AC-23 Delete moves the element to the trash; it no longer resolves; restore brings it back.
- [ ] AC-24 Pin an output version as an element (source `output`, name = title); pdf, brand kit and unfitting kinds refused.
- [ ] AC-25 `ElementLibrary` (kernel `ElementResolver` + extras): `resolve(ref)` returns the absolute path, `get` the record; missing or wrong kind → `ElementNotFound` with a plain message; `search` ranks library and pack elements by kind; `resolveMentions` keeps order and drops repeats.
- [ ] AC-26 `findByName`: one exact match → found; several → ambiguous (ask the user); none → missing with ≤ 3 suggestions.
- [ ] AC-48 `resolveInput` (W1): image ids → model images in order; mentions → a `<references>` block with name, kind and id (no paths, never model images); a gone element throws its plain message.
- [ ] AC-51 Installed voice-pack samples are `voice` elements (`pack-<id>`, source `pack`, `app-media://voice-sample/<id>`), listed and resolved with the library; rename, tags and delete refuse them.

**Attachments** (`src/main/assets/attachments/**`)
- [ ] AC-27 Staged images live in `<data>/sessions/<sid>/attachments/` (file, thumb, record), type sniffed from bytes; PDF and non-images refused with a reason.
- [ ] AC-28 `resolve(ids)` keeps order; repeats, > 5 images, > 25 MB together, or gone ids → plain errors.
- [ ] AC-29 Discard removes an unsent image; a sent one stays.
- [ ] AC-30 Promote an attachment to an `image` element (given name or file name).
- [ ] AC-31 Attach image/logo elements to a message (source `library`, element id kept); other kinds rejected ("only images").
- [ ] AC-32 `modelImages` returns base64 copies within the model limits, in order.

**Trash, storage, activity, media** (`src/main/assets/{trash,storage,activity,media}/**`)
- [ ] AC-33 One trash (kernel `Trash` + `putMany`, `list`, `onRestore`, `drop`, `sweep`): put (kind, title, bytes, 14-day expiry; unknown kind refused), several folders as one item, restore to origin (refused if it exists) with a per-kind hook, drop one/all with dry run, `empty()`, sweep expired; the Storage page sees the same trash and usage re-measures after emptying.
- [ ] AC-34 `classify`: current version → outputs, older → history, session files → sessions, attachments, library, trash, `tools/<id>` → modules, else other.
- [ ] AC-35 Usage tree session → output → version with bytes and titles; categories and modules summed; cached 60 s unless `fresh`.
- [ ] AC-36 Export zips `settings.json` + `data/` without trash, `.render` and `tools/`, via `.partial` then rename; progress counting → done; cancel in dialog → `{saved:false}`.
- [ ] AC-37 Activity: one run per turn (tool calls as steps, end state, last error) and per job (lane, step, progress); a turn in progress is `running`; newest first, ≤ 200; filter by session.
- [ ] AC-38 `app-media://output|element|attachment/…` URLs (ADR 0024) are built encoded and resolve only inside their jail (no records, `..`, non-UUIDs, other extensions, symlinks out).

**Renderer** (props-only components; pure view-models)
- [ ] AC-39 `@` at the start or after whitespace opens the picker; the query is the text up to the caret; `a@b`, a line break or two spaces close it.
- [ ] AC-40 The picker filters as you type (highlight resets), Down/Up wrap, Enter/Tab pick and close, Escape closes; keys are unhandled when closed or Enter has no match.
- [ ] AC-41 Picking writes `@Name ` and moves the caret after it; one mention per element, ≤ 10; mentions deleted from the text are dropped.
- [ ] AC-42 `MentionPicker` renders a listbox with kind icon/label per row, only the active row `aria-selected`, stable option ids, and "No elements match".
- [ ] AC-43 Gallery: kind chips with counts, card subtitle, title rule, delete and rollback prompts, filtered vs empty state; page shows cards.
- [ ] AC-44 Collections: name rules, count labels, keep/trash delete choices, 50 limit; page lists or shows an empty state.
- [ ] AC-45 Library: six kind tabs with counts, `accept` per kind, import toast text, delete prompt with usage, facts and `@Name` hint; page filters by kind and explains `@` when empty.
- [ ] AC-46 Storage: tree rows biggest first, category bars with shares, trash rows with days left, disk level, byte format; page shows tree, low-disk error, export, empty trash.
- [ ] AC-47 Activity: durations, row title/status/tone, session filter options; log lists runs or "No activity yet".
- [ ] AC-49 `OutputPreview`/`previewOf` picks image, video, audio, pdf page image or a file card by file type; unknown version or output → removed.

## Design

- **UI** (`docs/UI-ASTRYX.md`): `components/gallery/` GalleryPage, GalleryCard, OutputPreview (ClickableCard, Thumbnail, SegmentedControl, Selector, TextInput, MoreMenu, EmptyState); `components/collections/` CollectionsPage (Grid, AlertDialog); `components/library/` LibraryPage (TabList, Token, FileInput drop zone); `components/storage/` StoragePage (Table tree, ProgressBar, Banner, Section); `components/activity/` ActivityLog (List, StatusDot, Collapsible); `components/mentions/` MentionPicker (Popover, List/Item, Icon). Components take props; hooks (`use-gallery`, `use-library`, …) fetch in Phase 1. View-models: `lib/{gallery,library,mentions,storage}/`, `components/{collections,activity}/*-view.ts`.
- **Logic:** `outputs/` store (kernel port + rename, collections, remove, adoptVersions), gallery (pure), export, service, collections. `elements/` store, rules, resolve (`ElementLibrary` = kernel `ElementResolver` + `resolveMentions`, `findByName`; the instance is `ToolContext.elements`), pack-voices (read-only `pack` voice elements), service (import, pin, usage), turn-input (`resolveInput` for W1). `assets/` trash (one trash for every kind, restore hooks per kind), attachments (spec 026 behaviour on sessions), storage (usage, cache, export), activity (derive from `chat.ndjson` + jobs). `src/main/media/serve-harness.ts`: `app-media` resolvers (ADR 0024). `src/main/ipc/harness/handlers/{outputs,elements}.ts`: thin channel → service maps (written now; W4's `register.ts` composes them).
- **IPC:** `contract-outputs.ts` (`outputs:*`, `collections:*`, `storage:*`, `activity:list`; events `outputs:changed`, `storage:exportProgress`); `contract-elements.ts` (`elements:*`, `attachments:*`; event `elements:changed`).
- **Data:** `<data>/sessions/<sid>/outputs/<oid>/{output.json,v<n>/}`, `<data>/sessions/<sid>/attachments/`, `<data>/library/<kind>/<id>/{element.json,<file>}`, `<data>/collections/<id>.json`, `<data>/trash/<trashId>/{trash.json,content/}`. Brand kits live in `<data>/kits/<id>.json` (W5); each change is a version of a `brand-kit` output. Schemas: kernel `outputs.ts`, `elements.ts`; new `src/shared/assets/{gallery,collections,library,storage,activity,media-url,element-search}.ts`.

## Prior art

- Reused from this repo (moved, not rewritten): attachment sniff/check/thumbnail (`src/main/attachments/{sniff,check,images-electron}.ts`, spec 026), audio probe and import limits (`library/{probe,import}.ts`), zip export (`storage/export.ts`, yazl MIT, already a dependency), range serving (`media/serve.ts`), gallery export naming, storage tree view.
- Reference rules: Creative Flow MCP "resolve `@Name` before generating, ask on ambiguity, never invent" and Higgsfield `elements_*` (`docs/research/harness-apps-and-media.md` §2, §4.8) → `findByName`, `ElementNotFound`.
- Media hosts: ADR 0024 (amends 0016), same jail rules and range serving.
- Mention picker: built on Astryx Popover/List with ~60 lines of pure logic. ADR 0018 search for a reusable MIT picker (candidates react-mentions, tributejs) is **not done yet** (task P1-0); no new dependency may be added without it.

## Old files (Phase 1: move what is listed as reused, then delete)

- Main: `src/main/{versions,gallery,collections,library,storage,activity,attachments}/**` (move `attachments/{sniff,check,images-electron}.ts` → `assets/attachments/`, `library/probe.ts` → `elements/`, `gallery/thumbnail.ts` → `outputs/`, `storage/{walk,fs,usage-cache}.ts` → `assets/storage/`).
- Media (W7 owns `src/main/media/**`): delete `serve-brand.ts`, `serve-brand-session.ts`, `serve-library.ts` and the generation branch of `serve.ts` (+ tests); keep `protocol.ts`, `parseRange`, `serve-voice.ts`.
- Shared: `src/shared/{gallery,collection,library,media-library,storage,version,activity}.ts` and tests; `attachments.ts` is rewritten (W7 owns it: paths relative to the session folder, `libraryId` = element id, `attachmentUrl` removed); IPC `contract-{collections,storage,activity,media,attachments}.ts`.
- IPC handlers (W4 dir): `src/main/ipc/handlers/{activity,attachments,collections,gallery,library,media,storage,versions}.ts` + tests.
- Renderer: `components/{Gallery*,Collection*,CollectionsPage,Library*,Media*,Storage*,Version*,RollbackDialog,RenameDialog,DeleteDialog,MoveToCollectionDialog,ClearHistoryDialog,LowDiskBanner,PreviewBanner,DetailRail,ExportCard,ImageLightbox,AttachMenu,AttachmentChips,AttachmentThumbs,ComposerAttachments}.tsx`, `components/activity/{ActivityPage,ActivityRows,ActivityInspector,ActivityHeader}.tsx`; `lib/{gallery-view,collection-view,library-view,library-browse,library-audio-view,media-view,storage-view,storage-tree-view,storage-bulk-view,usage-view,versions-view,version-media,activity-view,runs-view,attach-state,attach-view,detail-facts}.ts` and `use-{gallery,collections,library,media,media-browse,audio-browse,storage,versions,activity,attachments,free-disk,detail-facts,run-actions}.ts` (+ tests). Voices pages stay with `src/main/voices` (lead to assign).

## Tasks (Phase 1, one commit each, `pnpm check` green)

- [ ] P1-0 docs(research): ADR 0018 search for a mention picker; record in Prior art.
- [ ] P1-1 feat(assets): trash store (AC-33 trash part).
- [ ] P1-2 feat(outputs): paths and output store (AC-1–6).
- [ ] P1-3 feat(outputs): gallery cards, filter and export (AC-7, 8, 10).
- [ ] P1-4 feat(outputs): output service with busy guard, rollback marks, kit restore, restore hooks (AC-7, 9, 11–13, 50).
- [ ] P1-5 feat(outputs): collections (AC-14–16).
- [ ] P1-6 feat(shared): element search and media URLs (AC-20, 38 builders).
- [ ] P1-7 feat(elements): import rules and store (AC-17–19, 21, 23).
- [ ] P1-8 feat(elements): service, usage, pin (AC-17, 18, 22, 24).
- [ ] P1-9 feat(elements): pack voices, resolver and turn input (AC-25, 26, 48, 51).
- [ ] P1-10 feat(assets): attachments on sessions (AC-27–32).
- [ ] P1-11 feat(assets): storage usage, cache, export (AC-33–36).
- [ ] P1-12 feat(assets): activity (AC-37).
- [ ] P1-13 feat(media): `serve-harness.ts` resolvers wired into `serve.ts`, old hosts removed (AC-38, ADR 0024).
- [ ] P1-14 feat(ipc): handler tests for `handlers/{outputs,elements}.ts` once `register.ts` is built.
- [ ] P1-15 feat(renderer): mention view-model, picker, hook (AC-39–42).
- [ ] P1-16 feat(renderer): gallery page, card, output preview (AC-43, 49).
- [ ] P1-17 feat(renderer): collections page (AC-44).
- [ ] P1-18 feat(renderer): library page (AC-45).
- [ ] P1-19 feat(renderer): storage page (AC-46).
- [ ] P1-20 feat(renderer): activity log (AC-47).
- [ ] P1-21 feat(shared): rewrite `src/shared/attachments.ts` for sessions and elements.
- [ ] P1-22 chore: delete old files above and both `pending.ts` helpers; rename pending tests.

## Kernel change requests

All resolved in kernel v2: KR-1 `create` takes the first `files`; KR-2 events spread; KR-3 W7 owns `attachments.ts`; KR-4 `Trash` and `ElementResolver` ports, `ToolContext.elements`; KR-5 `Element.seconds`. No open requests.

## Cross-workstream requests

- **W4:** compose `outputsHandlers`/`elementsHandlers` in `register.ts`; use `MentionPicker` props as written (`items, activeIndex, query, onPick, onActiveChange, onClose, listId`) with `useMentionPicker(elements)` — keys must stay in the textarea, so the 050 shape `{query,onPick,onClose}` is not enough; `OutputPreview({ detail, versionId, size })` with `outputs:get` fetched by the chat hook; provide `markRemoved(ref, versionIds, removed)` (patch `output` blocks), `mentionedIds()`, `isSent(sid, attachmentId)` and `logs(sid?)` from `chat.ndjson`; session delete via `Trash.put(dir, { kind: 'session', title })` + `onRestore('session')`; `chat:send` checks mentions with `ElementResolver.resolveMentions` and images with `AttachmentService.resolve`; pages take `onOpenSession`.
- **W1:** `resolveInput = createTurnInputResolver(...)` (AC-48); `isBusy(sid)` = `TurnRunner.isRunning(sid)` or W3 active jobs.
- **W3:** `JobQueue.list({ sessionId })` for activity; a way to know a session has running jobs for `isBusy`.
- **W5:** a `Thumbnailer(video, target)` for gallery previews; tools take `ElementRef` inputs and call `ctx.elements.resolve`; `restoreKit(output)` copies the current version's kit file to `<data>/kits/<id>.json` (AC-50); brand-kit versions list their files so export copies a folder.
- **W6:** `Probe` (ffprobe) for element import; voice/music by `ctx.elements.resolve({ id, kind: 'voice' | 'music' })` (pack voices are `pack-<id>`) instead of `rec:`/`track:` ids.
- **Lead:** none left (media ownership and handler files granted).

## Out of scope

- "Clear caches" and "Clear history" of spec 016 (dropped by lead decision; rollback + trash cover versions). Collections hold no brand kit or destination (lead decision).
- Move the data folder (ADR 0009 note), element folders/sub-collections, de-duplicating imports by hash.

## Open questions

- ADR 0018 search for a mention picker is still to do (P1-0).
- `ElementView` for pack voices: `bytes` is the sample size and `seconds` comes from the catalogue when known; fine?
