---
id: 020
title: Home dashboard (matches wireframe #dashboard)
status: in-progress # draft | approved | in-progress | done
---

## Goal

Home matches `docs/wireframes/index.html` `#dashboard`, built from real app data only.

## Prior art

Same as spec 019 (Astryx components only; the wireframe is the design source). No external dashboard kit used.

## Acceptance criteria

- [ ] Header "Welcome back" with the subtitle, "+ New generation" on the right.
- [ ] "Start something new" card with tiles Video, Image or poster, Carousel, PDF post; each opens `StartDialog` with that group's destinations only.
- [ ] Four KPI cards from real data: Generations, Collections, Brand kits, Storage used (with usage bar).
- [ ] "Continue" row: latest generations as cards with kind and version badge, opens the chat; "Open gallery" button.
- [ ] Collections list (name, destination, item count, kit) with an "All" button; "Needs attention" lists only problems or optional downloads (module not installed with Install button, Claude not ready) and is hidden when all is healthy.
- [ ] Each section has its own loading, empty and error state.
- [ ] Sidebar grouped as in the wireframe (Dashboard, Gallery, Organize: Collections, Brand kits, Voices and music; System: Storage, Setup, Settings) with a module-health note at the bottom.
- [ ] Search field is omitted (the app has no search feature); recorded in `docs/DECISIONS-FOR-REVIEW.md`.

## Design

- **UI:** `HomePage` composed of `home/*` section components, `PageHeader`, state components.
- **Logic:** `lib/home-view.ts` pure helpers (kpis, attention items, start tiles) with tests.
- **IPC:** none new (`generations:list`, `collections:list`, `brand:list`, `storage:usage`, `modules:list`).

## Out of scope

- Search, new data.

## Tasks

- [ ] home-view helpers (tests first)
- [ ] Home sections
- [ ] Sidebar grouping and module-health note
- [ ] Wireframe comparison

## Open questions

- None.
