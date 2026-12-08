---
id: 006
title: Gallery
status: draft # draft | approved | in-progress | done
---

## Goal

One page shows everything the user made (each generation's current version), opens a detail page with older versions and settings, and a "Continue in chat" button returns to the generation; the user can also filter, rename, export and delete.

## Rules taken from ADRs (not open)

ADR 0010: the Gallery shows current versions; the detail page shows a preview of the current version, its settings, the previous versions (preview-only) and **Continue in chat**; roll back deletes newer versions (reused from slice 5). ADR 0009: deletions go to a short-lived trash and can be undone; deleting something others depend on asks first; export is supported. ADR 0016: further file types for media are added in one function with a new test. Roadmap slice 6: older versions can be previewed with a banner ("Back to current", "Roll back to this version").

## User stories

- As a creator, I want to see everything I made in one place, so that I can find it again.
- As a creator, I want to open an item and see its older versions, so that I can compare or go back.
- As a creator, I want a Continue in chat button, so that I can keep changing it.
- As a creator, I want to rename, export and delete items, so that I stay in control of my files.

## Acceptance criteria

- [ ] `gallery:list` returns one item per generation: id, title, kind, destination, createdAt, current version id and stage, version count, thumbnail path (optional). Generations with no version yet are included with "No video yet" and open into the chat. Newest first (tested with a fake store).
- [ ] Thumbnails: a JPEG frame is made with ffmpeg for the current version (`versions/vN/thumb.jpg`), lazily and one at a time, when the list is requested and the file is missing. Failure or missing ffmpeg shows a placeholder, never an error. Served through `app-media://` (extension `.jpg` added with a test; path jail unchanged).
- [ ] The grid shows thumbnail, title, destination, a version badge ("v2") and a "Draft" tag when not final. Filter chips by kind. Empty state with a New button. Only kind `video` exists today; filters list kinds that have items.
- [ ] Detail page: player for the selected version, settings (kind and destination shown as locked), version list. Selecting an older version previews it with a banner "Previewing v1" and the buttons "Back to current" and "Roll back to this version" (calls `versions:rollback` from slice 5, with the same confirmation).
- [ ] **Continue in chat** opens that generation's chat (same navigation as Home).
- [ ] Rename updates the title (validated, non-empty, max 80 chars); the chat header and Home list show it.
- [ ] Export saves the final video (or the draft when no final exists) to a location chosen in a save dialog opened by main. The renderer never touches the filesystem or dialogs.
- [ ] Delete asks for confirmation and moves the generation folder to `<data>/trash/<id>-<timestamp>`; a toast offers Undo (`gallery:restore`). It refuses while a turn or render runs. The dependency check exists as `dependentsOf(id)` returning an empty list today (brand kits and collections arrive later) and the dialog lists dependents when there are any (tested with a fake).
- [ ] Gallery and Home list stay in sync after rename and delete.
- [ ] Covered by tests (fake store, fake ffmpeg runner, fake dialog); manual run: make two generations, thumbnails appear, open detail, preview v1, roll back, continue in chat, rename, export, delete and undo.

## Design

- **Index:** derived in code from `generations` store + version store `list` (slice 5); no separate persisted index file. `src/main/gallery/index.ts`.
- **Thumbnails:** `Thumbnailer` port (`src/main/gallery/thumbnail.ts`) with `FakeThumbnailer` and `FfmpegThumbnailer` (argv builder tested; frame at 1 s or the first frame for shorter clips; ffmpeg path from the same module state the renderer uses), serial queue.
- **Store additions** (`generations/store.ts`): `rename`, `moveToTrash`, `restoreFromTrash`.
- **IPC:** `gallery:list` `{}` -> `GalleryItem[]`; `gallery:rename` `{id, title}` -> `GalleryItem`; `gallery:export` `{id, versionId?}` -> `{saved: boolean}`; `gallery:delete` `{id}` -> `{trashId}` (or error text when busy); `gallery:restore` `{trashId}` -> `GalleryItem`. Roll back and version list reuse `versions:*`.
- **UI:** `GalleryPage`, `GalleryCard`, `GalleryDetail`, `PreviewBanner` (Astryx; read `docs/UI-ASTRYX.md`); pure `lib/gallery-view.ts` (filter, badge text). The `gallery` page already exists in `Shell.tsx` as a placeholder; detail is state inside the page (`galleryId`), not a new nav item. Wireframe `#gallery`.

## Touches (for the orchestrator)

- Shared: new `src/shared/gallery.ts`, **`src/shared/ipc/contract.ts`**
- Main: new `src/main/gallery/` (`index.ts`, `thumbnail.ts`, tests), `generations/store.ts`, `media/serve.ts` (+ test), new `ipc/handlers/gallery.ts`, **`ipc/handlers/index.ts`**, `src/main/index.ts` (dialog and thumbnailer wiring)
- Renderer: **`components/Shell.tsx`**, `App.tsx`, `HomePage.tsx` (shared rename), new `GalleryPage.tsx`, `GalleryCard.tsx`, `GalleryDetail.tsx`, `lib/gallery-view.ts`, `lib/use-gallery.ts`
- Reads only: `versions/store.ts`, `versions:*` channels (needs slice 5 finished first).
- Does not touch `system-prompt.ts`, `tools`, `blocks.ts`, `build/*`. No new dependencies.

## Out of scope

Collections and their grid (15), search by text, sorting options, bulk actions, kinds other than video (9), trash expiry and trash browser (16), "Show in folder".

## Tasks

- [ ] Schemas: `GalleryItem` and the five `gallery:*` channels in the contract + tests
- [ ] Gallery index from generations and versions (including generations without a version) + tests
- [ ] `Thumbnailer` port, fake, ffmpeg argv builder and serial queue + tests
- [ ] `app-media` serves `.jpg` under `versions/` + path-jail tests
- [ ] Store: rename, move to trash, restore, busy refusal + tests
- [ ] Export through an injected save dialog + tests
- [ ] Handlers `gallery:*` and wiring (`handlers/index.ts`, `index.ts`)
- [ ] `gallery-view` and `use-gallery` (pure logic first) + tests
- [ ] `GalleryPage` grid, filters, empty state, Shell wiring
- [ ] `GalleryDetail`: player, settings, versions, preview banner, roll back and Continue in chat
- [ ] Rename, export and delete-with-undo UI
- [ ] Manual run in the real app; mark spec done

## Decisions taken (for owner review)

1. **No persisted gallery index;** the list is computed from the folders on request. Simple and cannot go stale. Alternative: a cached index file (faster with hundreds of items, more to keep in sync).
2. **Thumbnails are made lazily by ffmpeg,** stored beside the version, with a placeholder on failure. Alternative: make them right after each render.
3. **Generations with no video yet appear in the Gallery** (marked "No video yet") so nothing the user started is invisible.
4. **Delete moves the whole generation folder to `<data>/trash/`** with an undo toast; the expiry sweep and trash browser are slice 16.
5. **Export copies the final** (draft if no final) through a main-process save dialog; no format conversion.
6. **Detail is a state inside the Gallery page,** not a new route or nav item.
7. **Rename limit:** 1 to 80 characters, trimmed.
8. **Filters:** by kind only (what the roadmap lists); no text search in v1.
9. **Dependency check is a seam returning no dependents today,** because brand kits and collections do not exist yet.

## Open questions

None.
