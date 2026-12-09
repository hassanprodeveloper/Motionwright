---
id: 034
title: Storage tree table
status: done # draft | approved | in-progress | done
---

## Goal

On Storage, videos expand to their versions with sizes, sort by any column, and can be selected for bulk actions.

## Prior art

Astryx page template `table-tree` (MIT, Copyright Meta Platforms; ADR 0018). Taken: core `Table` with `useTableTreeState`/`useTableTreeData`, `useTableSortable(State)`, plus core `useTableSelection(State)` and `TableSelectionToolbar`. Dropped: breadcrumbs, README pane, commit rollups, custom keyboard plugin, `lucide-react`, StyleX.

## Acceptance criteria

- [x] A video row expands to its versions (newest first, the current one badged), each with its size.
- [x] Name, Current, History and Total sort; versions sort inside their video.
- [x] A checkbox on each video (not on versions) selects it; a toolbar shows the count and Unselect All.
- [x] Bulk actions: Clear history (same preview and confirm as before, "Free X" equals the dry run), Re-voice (spec 021, only eligible videos), Export (one save dialog per video), Move to trash (confirm, 14 days, restorable).
- [x] Usage card, Clear all history, working files, trash, tools removal, low-disk banner, export all and the Re-voice panel are unchanged.
- [x] `storage:usage` reports `versions` per generation (bytes of each version folder without its thumbnail).

## Design

- **UI:** `StorageTree` (table), `StorageGenerations` (card and toolbar actions), `StoragePage` wires actions; `VoiceoverPanel` now takes the shared `useVoiceover` state.
- **Logic:** `lib/storage-tree-view.ts`, `lib/storage-bulk-view.ts` (pure, tested); `main/storage/usage.ts` adds per-version bytes.
- **IPC:** `storage:usage` output gains optional `generations[].versions` (Zod in `shared/storage.ts`).

## Out of scope

Per-version delete; resizable columns.

## Tasks

- [x] Per-version bytes in usage (tests first)
- [x] Tree rows, comparators, bulk summary (tests first)
- [x] Table, toolbar, bulk actions
