---
id: 035
title: Gallery search and sort
status: done # draft | approved | in-progress | done
---

## Goal

Find a generation fast: type to search, pick a sort order, keep the kind and collection filters.

## Prior art

Astryx page template `library` (MIT, Copyright Meta Platforms; ADR 0018). Taken: search `TextInput` with start icon, sort `DropdownMenu`, toggle-button category row. Not taken: `OverflowList` (one kind exists today), section grouping, heroicons.

## Acceptance criteria

- [x] Search matches title, collection name and destination label, ignoring case; a blank query keeps all.
- [x] Sort: Newest (default), Oldest, A to Z, Z to A; the input list is not mutated.
- [x] Kind toggles and the collection selector still work and combine with search.
- [x] No result shows an EmptyState with "Clear search and filters"; loading, error and empty-gallery states are unchanged.

## Design

- **UI:** new `GalleryToolbar`; `GalleryPage` composes filter, search, sort.
- **Logic:** `searchItems`, `sortItems`, `SORT_LABELS` in `lib/gallery-view.ts` (tested).
- **IPC / Data:** none.

## Tasks

- [x] Search and sort logic with tests
- [x] Toolbar and page wiring
