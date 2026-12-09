---
id: 030
title: Shell rail and footer (shell-side-nav template)
status: done # draft | approved | in-progress | done
---

## Goal

The side rail follows the Astryx `shell-side-nav` template: brand heading, grouped and iconed items, collapsible and resizable, a footer with Setup, Settings and a module-health note, above the existing Claude status bar. Nothing is removed: every page and the nested generation pages stay reachable.

## Prior art

- Template `shell-side-nav` (Astryx 0.7.19 page templates, MIT, Meta Platforms; `docs/decisions/0018`). Taken: `SideNav collapsible resizable`, `SideNavHeading` + `NavIcon`, `SideNavSection isHeaderHidden`/titled sections, `Divider`, `StatusDot`, footer slot. Not taken: workspace/conversation history (no such data), `@heroicons/react` (icons are three-line SVG glyphs in `NavIcons.tsx`, no new dependency), demo toasts.

## Acceptance criteria

- [x] Groups Create (Home, Gallery, Collections), Assets (Library, Brand kits, Storage), footer (Setup, Settings); every item has an icon and a selected state.
- [x] Rail collapses to icons and resizes; width persists (`autoSaveId`).
- [x] Footer shows a module-health note (`StatusDot` + text) that opens Setup; the Claude status bar stays pinned at the bottom.
- [x] Nav is data (`lib/nav-view.ts`): adding an item (e.g. Activity, a settings dialog) is one row plus a `Page` id and icon.
- [x] Verified in the real app (wide, collapsed, narrow).

## Design

`lib/nav-view.ts` (pure config + `moduleHealthNote`, tested), `components/AppSideNav.tsx`, `components/NavIcons.tsx`; `Shell.tsx` uses `useModules` for the note. No IPC change.

## Out of scope

Recent-generations history in the rail; the `.mw-frame` grid for the status bar stays (AppShell has no footer slot).
