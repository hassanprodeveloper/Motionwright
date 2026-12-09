---
id: 033
title: Gallery detail two-column layout
status: done # draft | approved | in-progress | done
---

## Goal

A generation's detail page shows the player and versions on the left and a facts rail on the right, with every action in the page header.

## Prior art

Astryx page template `work-item-detail` (MIT, Copyright Meta Platforms; ADR 0018). Taken: structure (main column plus complementary property rail, stacks under 1024px, `MetadataList` for facts). Dropped: comments, assignee, status selector, subtasks, StyleX (inline tokens instead, no new compiler), heroicons.

## Acceptance criteria

- [x] Player and versions list on the left; `MetadataList` rail on the right (kind, destination, brand kit, collection, size, duration, updated), then the version's settings and files.
- [x] Size comes from `storage:usage`, duration from the video metadata, brand kit name from the version settings; unknown facts are left out.
- [x] Version rows carry Draft or Final plus Current badges.
- [x] Back, Move, Copy design, Rename, Export, Delete and Continue in chat sit in the page header.
- [x] Rollback, preview banner, nothing-made-yet, error and loading states behave as before.
- [x] Under 1024px wide the rail stacks below the left column.

## Design

- **UI:** `GalleryDetail`, new `DetailRail`; `GalleryActions` now returns buttons for the header.
- **Logic:** `lib/detail-facts.ts` (pure, tested), `lib/use-detail-facts.ts`.
- **IPC:** none new. **Data:** none.

## Out of scope

Shared panel with the chat version drawer (later slice).

## Tasks

- [x] Facts logic with tests
- [x] Layout, rail, header actions, version badges
