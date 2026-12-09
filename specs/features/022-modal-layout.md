---
id: 022
title: Modal layout (scrolling body, fixed header and footer)
status: done # draft | approved | in-progress | done
---

## Goal

Every modal fits the window: content taller than the window scrolls inside the modal while the title and the action buttons stay visible.

## Prior art

Astryx `Dialog` (`maxHeight`, `padding`) and `DialogHeader`, read with `pnpm exec astryx component Dialog --props`. Astryx has no footer or scrolling-body slot, so one shared wrapper adds them. `Drawer` already scrolls its content under its header, so drawers are unchanged.

## Acceptance criteria

- [x] `components/AppModal.tsx` is the only modal shell: header (title, close), scrolling body, fixed footer; height capped to `calc(100dvh - 4rem)`.
- [x] All 11 dialogs use it: Start, Delete, Rename, Rollback, Design brief, Clear history, Collection, Collection delete, Move to collection, Brand delete, Library rename and delete.
- [x] Verified in the running app at 1000x500: body scrolls, header and footer stay visible (Start with Instagram Reel, New collection, Design brief, Clear history, Rename, Delete, Move).
- [x] Version drawer and library sheet keep the Astryx `Drawer` (its content scrolls under a fixed header; checked for the version drawer).

## Design

- **UI:** `AppModal` props `isOpen`, `onClose`, `title`, `footer`, `width`, `children`. Body is `flex: 1 1 auto; min-height: 0; overflow-y: auto`.
- **Logic / IPC / data:** none.
