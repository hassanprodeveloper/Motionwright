---
id: 015
title: Collections
status: draft # draft | approved | in-progress | done
---

## Goal

The user creates a collection (a playlist, a Shorts series, a set of Reels) with a brand kit, one destination and an optional design brief, starts new generations inside it so each inherits those settings, sees the items as a playlist-style grid, and can move items in and out and delete the collection with a choice for its items.

## Rules taken from ADRs (not open)

ADR 0002 and 0009: collections are plain files on the user's machine with full create, read, update and delete; deleting something others depend on first asks what happens to the dependents, and deletes go to the short-lived trash with undo. ADR 0010: kind and destination are locked per generation, so a collection fixes **one destination** and a generation can only join a collection with the same destination. Generations keep their own snapshot of the brand kit (010) and applied design brief (014), so editing or deleting a collection or kit never changes a finished generation. ADR 0014: a collection can hold a design brief, so every new generation started inside it begins with that look. Glossary: a **Collection** shares a brand kit and a destination preset and can hold a design brief; the UI may label it by kind ("Playlist" for YouTube) but the concept is one; its items also appear in the Gallery; **One-off** is a generation with no collection. Architecture section 7: `collections/<id>.json`, membership on `generation.json`. ADR 0018: reuse before build (see Prior art). Roadmap slice 15: schema, list and grid, create and edit, start inside a collection, move items, delete with item choice.

## Facts checked on the current code (2026-12-09)

- `Generation` (`src/shared/generation.ts`) has no collection field; `generation.json` is read and written by `generations/store.ts`. `GalleryItem.dependents` and `gallery/wire.ts` `dependentsOf` exist and return `[]`. 010 (approved) adds the brand kit store, `brand:usage` that "takes a list of dependents providers", and the generation snapshot. 013 (draft) adds `presetOf` and `state/preset.json`; 014 (draft) adds `DesignBrief`, `parseBrief`, `applyBrief` and `state/design-brief.md`.
- The Gallery lists by scanning generation folders (no index file, 006). There is no Collections nav item or page. The wireframe `docs/wireframes/index.html` has `#collections`, "Add to a collection" and the line "A collection preselects brand kit, destination and its design brief" (read before the UI tasks).
- Start dialog (`StartDialog.tsx`) picks kind and destination and calls `generations:create`.

## User stories

- As a creator, I want a collection for my Shorts series, so that every Short has the same brand, size and look.
- As a creator, I want to start a new item inside a collection and not pick the brand kit, destination or look again.
- As a creator, I want to see a collection as a grid in order, like a playlist.
- As a creator, I want to move a video into or out of a collection, so that I can tidy up later.
- As a creator, I want to delete a collection and choose whether its items stay.

## Acceptance criteria

- [ ] **Schema:** `Collection {id (uuid), name (1 to 60), destination (DestinationId), brandKitId (string|null), designBrief (string|null, at most 12 000 characters, validated with `parseBrief` from 014 on save), createdAt, updatedAt}`; `CollectionSummary` adds `itemCount`, `coverThumbnails` (up to 4 relative paths), `brandKitName|null`, `destinationLabel`. Stored as `<data>/collections/<id>.json`. At most 50 collections. `Generation` gains optional `collectionId` (old records still parse; tested).
- [ ] **Store:** list (newest updated first), get, create, update, delete. Writes are atomic. An invalid file is skipped with a logged reason, never crashes (tested). Membership lives only in `generation.json` (`collectionId`), so there is no second list to keep in step; `itemsOf(id)` scans generations (as the Gallery does).
- [ ] **Create and edit:** name, destination (choose from the 013 presets; **locked after the first item**, shown disabled with the reason), brand kit select (from 010, or none), design brief textarea with the same validation and preview as 014 (summary line, errors). Invalid input disables Save and says why. Changing the brand kit or brief affects **new** generations only; the dialog says so.
- [ ] **Start inside a collection:** "New in this collection" opens the start dialog with destination (so kind) locked and shown, the brand kit preselected from the collection (changeable), and the brief applied; on create the generation gets `collectionId`, the 010 kit snapshot and the 014 applied brief. If the collection's kit has been deleted or its brief no longer parses, the item is created without it and the chat shows one notice (tested). The start dialog elsewhere gains an optional "Add to a collection" select listing collections that match the chosen destination (wireframe).
- [ ] **Playlist-style grid:** the collection page shows its items as cards (reuse the Gallery card: thumbnail, title, version badge, kind) in creation order, with the collection header (name, destination label, brand kit chip with colour strip, brief chip, item count) and the actions New, Edit, Delete. Items open the Gallery detail page. An empty collection shows a prompt to start the first item.
- [ ] **Collections list:** a "Collections" nav item and page show cards (name, destination label, brand strip, item count, up to four cover thumbnails). The Gallery card shows a small collection badge, and the Gallery gains a collection filter next to the kind filter (006 filter code reused).
- [ ] **Move items:** from the Gallery detail page and from a collection card menu, "Move to collection" lists collections with the **same destination** (others are not shown; if none, says why) plus "No collection". Moving changes only `collectionId`; the generation keeps its own kit snapshot and brief (the dialog says so; tested: kit and brief files unchanged). Refused while the generation is busy (same check as rename and delete in 006).
- [ ] **Delete collection:** a dialog states the item count and offers **Keep items as one-offs** (default) or **Move items to trash too**. Keep clears `collectionId` on each item; trash moves each item through the existing generation trash; the collection file goes to the global trash. One undo toast restores the collection and, if trashed, all its items together (tested with fakes, including a failure half-way: nothing is lost and the error says what remains).
- [ ] **Dependents:** `brand:usage` lists collections that use the kit (the dependents-provider hook from 010) and the brand delete dialog says "used by N collections; new items in them will have no kit"; deleting the kit sets `brandKitId` to null in those collections (tested). Deleting a generation just removes it from its collection (no dialog).
- [ ] **IPC:** `collections:list`, `collections:get {id}` (collection plus item ids), `collections:create`, `collections:update`, `collections:delete {id, items 'keep'|'trash'}` (returns trash ids), `collections:restore {trashIds}`, `collections:move {generationId, collectionId|null}`. `generations:create` input gains optional `collectionId`.
- [ ] **Agent:** nothing new. The collection brand kit and brief reach the agent only through the generation's snapshot, so the system prompt and tool list are unchanged (tested: no `collection` text in the prompt). The context shows the collection name in one line so the agent can say "in your Shorts series".
- [ ] Covered by unit tests with fake stores and a fake dialog; manual run in the real app with the real CLI: create a collection with a kit and a brief, start two items, move one out, delete with each choice, undo.

## Design

- **Schemas:** `src/shared/collection.ts` (`Collection`, `CollectionInput`, `CollectionSummary`, caps); `src/shared/generation.ts` (`Generation.collectionId?`).
- **Main:** `src/main/collections/store.ts` (CRUD, atomic, invalid skipped), `members.ts` (`itemsOf`, `move`, `clearAll`), `inherit.ts` (collection to start settings: destination, kit snapshot request, brief apply request), `remove.ts` (delete with item choice, restore), `summary.ts` (counts, covers), `wire.ts`, `ipc/handlers/collections.ts`. Edits: `generations/store.ts` (`collectionId` in create and a setter), `chat/start-form.ts` and the create handler (inherit), `brand/usage.ts` (dependents provider), `gallery/wire.ts` (collection name and filter data).
- **IPC** (`src/shared/ipc/contract.ts`): the seven channels above plus the `generations:create` field.
- **UI:** `CollectionsPage`, `CollectionPage` (grid), `CollectionDialog` (create and edit), `CollectionDeleteDialog`, `MoveToCollectionDialog`, `lib/collection-view.ts` (pure: labels, filter, destination match, delete prompt text), `lib/use-collections.ts`, small edits to `Shell.tsx`, `GalleryCard.tsx`, `GalleryPage.tsx`, `GalleryDetail.tsx`, `StartDialog.tsx`. Astryx: read `docs/UI-ASTRYX.md`; wireframe `#collections`.
- **Data:** `collections/<id>.json`; `collectionId` in `generation.json`; nothing else new.

## Prior art

Scouted 2026-12-09 (GitHub API `license.spdx_id`, `pushed_at`, npm registry):

| Candidate                                                                                      | SPDX                           | Last push or release                                                                                                            | Fit                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://github.com/immich-app/immich (albums)                                                  | **AGPL-3.0**                   | 2026-12-08                                                                                                                      | Albums as a user-owned group of assets; concept only. AGPL: ideas only, no code (ADR 0005).                                                                                                          |
| https://github.com/jellyfin/jellyfin (collections, playlists)                                  | **GPL-2.0**                    | 2026-12-08                                                                                                                      | Same idea (a collection holds items and is shown as a grid). Ideas only.                                                                                                                             |
| https://github.com/photoprism/photoprism (albums)                                              | NOASSERTION (not read in full) | 2026-12-08                                                                                                                      | Not used; licence unclear, so per ADR 0018 not touched.                                                                                                                                              |
| https://github.com/clauderic/dnd-kit, npm `@dnd-kit/core` 6.3.1 and `@dnd-kit/sortable` 10.0.0 | MIT                            | repo pushed 2026-12-01; the published `core` and `sortable` were last released 2024-12; new `@dnd-kit/react` is 0.5.3 (pre-1.0) | Would give drag to reorder. **Not used in this slice**: order is creation order, move is a dialog (decision 4). A candidate if manual order is added; recheck then which package line is maintained. |

Result: **no open-source project fits as code.** A collection here is a small data model (a JSON file, a field on each generation, a filtered grid) built from parts the app already has: the Gallery card and filter, the 010 kit store, the 014 brief parser. Nothing is added to `THIRD-PARTY.md` and no dependency is added.

## Decisions taken (for owner review)

1. **Membership is a field on the generation (`collectionId`),** not a list in the collection file: one source of truth, no drift, matches `docs/architecture.md` (`generation.json` lists the collection), and delete or restore of a generation needs no collection edit.
2. **One destination per collection, locked after the first item.** Kind and destination are locked per generation (ADR 0010), so a mixed collection could never share a preset; a "Playlist" is a YouTube video collection, a "Shorts series" is a Short collection.
3. **Inheritance is by snapshot at start.** New items copy the kit (010) and the brief (014) at creation. Later edits to the collection or kit change only future items; no re-sync (same as 010 decision 1).
4. **Order is creation order, no drag and drop yet,** and moving between collections is a dialog. Smaller, testable and enough for the roadmap outcome; dnd-kit is noted for later.
5. **Moving an item keeps its own look.** Only `collectionId` changes; we do not rebuild the item to match the new collection. Only same-destination collections are offered.
6. **Delete asks once and defaults to safe:** keep items as one-offs (default) or trash them; one undo restores everything.
7. **Deleting a brand kit used by a collection** clears the collection's kit (with the 010 dialog warning), rather than blocking the delete.
8. **A collection brief is stored as text** and validated with the 014 parser on save; if it later fails to parse, new items start without it and say so.
9. **No agent change,** so the tool list and prompt stay as they are; the generation carries everything the agent needs.
10. **Collection limit 50 and brief cap 12 000 characters** are app choices, not platform limits.

## Touches (for the orchestrator)

- Shared: new `src/shared/collection.ts`; **`src/shared/generation.ts`** (`collectionId`; 009 to 013 also edit), **`src/shared/ipc/contract.ts`** (7 channels plus create input; 010, 011, 013, 014 also edit).
- Main: new `src/main/collections/`, `ipc/handlers/collections.ts`, **`ipc/handlers/index.ts`**, `src/main/index.ts`, `generations/store.ts`, `chat/start-form.ts`, `brand/usage.ts` and its delete flow (010), `brand/snapshot.ts` (reused), `brief/apply.ts` and `parse.ts` (014, reused), `gallery/wire.ts`, `gallery/service.ts` (move and delete refusal reuse `isBusy`), `generations/context.ts` (one line).
- Renderer: new `CollectionsPage.tsx`, `CollectionPage.tsx`, `CollectionDialog.tsx`, `CollectionDeleteDialog.tsx`, `MoveToCollectionDialog.tsx`, `lib/collection-view.ts`, `lib/use-collections.ts`; edits to **`Shell.tsx`** (nav and route; 008, 010, 011 also edit), `GalleryCard.tsx`, `GalleryPage.tsx`, `GalleryDetail.tsx`, `StartDialog.tsx`, `BrandDeleteDialog.tsx`.
- Dependencies: none new.
- Conflicts: needs 010, 013 and 014 merged (kit snapshot, presets, brief). Tasks 1 to 4 (schema, store, members, remove) are new files and can start once the 010 schemas exist; UI tasks edit shared screens, run them serially.

## Out of scope

Drag to reorder and manual order, nested collections, a generation in several collections, mixed destinations, sharing or exporting a collection as a folder or zip, batch creation of many items, re-syncing existing items when the collection or kit changes, collection-level voice or music, cover image choice, collection templates, scheduling or publishing, Storage screen totals per collection (slice 16).

## Tasks

- [ ] Docs and facts: read the wireframe `#collections`; confirm the 010 usage-provider hook and the 014 parser signatures; add the one-line architecture note (membership on the generation)
- [ ] Schemas: `Collection`, input, summary, `Generation.collectionId` optional, seven `collections:*` channels and the create field + tests (old generations parse)
- [ ] Collection store (CRUD, atomic, invalid skipped, 50 cap, name rules) + tests
- [ ] Members: `itemsOf`, `move` (same destination only, busy refused), `clearAll` + tests
- [ ] Inheritance: collection to start settings, kit snapshot and brief apply, missing kit or bad brief notice + tests with fakes
- [ ] Delete with item choice, global trash, restore together, half-way failure + tests
- [ ] Brand usage provider and kit-delete clearing collections + tests (touches 010 code)
- [ ] `collections:*` handlers, create-input field, wiring + tests
- [ ] UI: `lib/collection-view.ts` and `use-collections.ts` + tests
- [ ] UI: nav item and Collections page with cards
- [ ] UI: create and edit dialog (destination lock, brand select, brief preview)
- [ ] UI: collection page grid and "New in this collection"; start dialog "Add to a collection"
- [ ] UI: move dialog, Gallery badge and collection filter
- [ ] UI: delete dialog with item choice and undo toast
- [ ] Manual run in the real app with the real CLI; mark spec done

## Open questions

1. **Allow a collection with no destination (any destination)?** Recommended default: no (decision 2); revisit if users want a "campaign" with mixed formats, which is a different concept than the glossary's.
2. **Should deleting the last item remove an auto-created collection?** Recommended default: no, collections are only created by the user.
3. **Item order after a move in:** creation date of the generation, not the move date. Recommended default: keep; owner may prefer "added to collection" order, which needs a second field.
