---
id: 042
title: Voices and Music list views and the slide-over picker
status: in-progress # draft | approved | in-progress | done
---

## Goal

Voices and Music use the same toolbar (search, sort, filter) over a list with the audio preview and language and licence badges, and the slide-over picker (chat attach, voice and music panels) follows the same pattern while staying a Drawer.

## Prior art (ADR 0018)

Astryx `library` template (MIT, Meta), as in spec 041: toolbar and no-results state taken. The template has no list view, so the rows keep the Astryx `List` and `ListItem` already used here. Slide-over stays an Astryx `Drawer`.

## Acceptance criteria

- [ ] Rows merge preset voices (language and licence badges, "Preset") and own entries (duration, "Yours").
- [ ] Search matches name, language and licence; sort Newest (own entries first), Oldest, A to Z, Z to A; filter All, Presets, Yours (only when both exist).
- [ ] Play preview, rename, delete with usage count and add still work; the actions of an own entry sit in a `MoreMenu`, play stays visible.
- [ ] Loading, error and empty states unchanged; no match shows "Clear search and filters".
- [ ] `LibrarySheet` shows the same toolbar and rows in the Drawer and still closes and reports after adding.

## Design

- **UI:** `LibraryList` composes `LibraryToolbar` and `AudioRows`.
- **Logic:** `lib/library-audio-view.ts` (rows, search, sort, filter; tested).
- **IPC / Data:** none.

## Tasks

- [ ] Audio rows logic with tests
- [ ] Rows and toolbar in LibraryList
- [ ] Slide-over check
