---
id: 041
title: Library page on the library template, Reference media grid
status: in-progress # draft | approved | in-progress | done
---

## Goal

The Library page looks and behaves like the Astryx `library` template (header, search, sort, filter toggles, card grid, empty result), and Reference media becomes that template's thumbnail grid with multi-select and bulk delete.

## Prior art (ADR 0018)

Astryx page template `library` (MIT, Copyright Meta Platforms), already studied in the adoption plan (section 8). Taken: `TextInput` search with start icon, `ToggleButtonGroup` filter row, sort `DropdownMenu`, `Grid` of `Card padding={0}` with a 16/9 thumbnail and a `Section` of title and description, "no results" state. Not taken: `OverflowList` (four type filters at most), category sections (one flat grid), heroicons (Astryx `startIcon="search"`). Added on top (the template has no selection): a checkbox per card and a selection bar with bulk delete. Spec 035 already moved the same toolbar pattern to the Gallery.

## Acceptance criteria

- [ ] Search matches name and image type, ignoring case; blank keeps all.
- [ ] Sort: Newest (default), Oldest, A to Z, Z to A; the input is not mutated.
- [ ] Type filter toggles (All, PNG, JPEG, WebP, GIF) only list types that exist.
- [ ] Cards show the thumbnail, name and facts; rename and delete live in a `MoreMenu`; clicking the thumbnail opens the lightbox.
- [ ] Select cards with a checkbox; the selection bar shows the count, Select all, Clear and Delete; bulk delete asks once, with the summed usage count, then deletes all.
- [ ] Import by dialog, paste and drop, rename, delete with usage check and loading, error and empty states all still work.
- [ ] No match shows an empty result with "Clear search and filters".
- [ ] The chat attach picker (Drawer) uses the same cards in a compact grid, selecting with the card checkbox.

## Design

- **UI:** `LibraryToolbar` (search, filters, sort; shared with 042), `MediaCard`, `MediaGrid` (Grid of cards), `MediaSelectionBar`, `MediaLibrary` composes. `LibraryPage` keeps the SegmentedControl.
- **Logic:** `lib/library-browse.ts` (search, sort, filter; tested), `mediaBulkDeletePrompt` in `lib/media-view.ts`, `removeMany` in `use-media`.
- **IPC / Data:** none; uses `library:media*`.

## Tasks

- [ ] Browse logic and bulk prompt with tests
- [ ] Toolbar, card, grid and selection bar
- [ ] Media library on the template, picker reuses the cards
