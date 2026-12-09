---
id: 020
title: Home dashboard (matches wireframe #dashboard)
status: done # draft | approved | in-progress | done
---

## Goal

Home matches `docs/wireframes/index.html` `#dashboard`, built from real app data only.

## Prior art

Same as spec 019 (Astryx components only; the wireframe is the design source). No external dashboard kit used.

## Acceptance criteria

- [x] Header "Welcome back" with the subtitle, "+ New generation" on the right.
- [x] "Start something new" card with tiles Video, Image or poster, Carousel, PDF post; each opens `StartDialog` with that group's destinations only.
- [x] Four KPI cards from real data: Generations, Collections, Brand kits, Storage used (with usage bar).
- [x] "Continue" row: latest generations as cards with kind and version badge, opens the chat; "Open gallery" button.
- [x] Collections list (name, destination, item count, kit) with an "All" button; "Needs attention" lists only problems or optional downloads (module not installed with Install button, Claude not ready) and is hidden when all is healthy.
- [x] Each section has its own loading, empty and error state.
- [x] Every card and button links into an existing page (Open gallery, Collections All, recent item opens its chat, Brand kits and Storage KPIs, Install for modules).
- [x] Navigation, sidebar grouping and page names stay exactly as they are (owner directive); the wireframe's search field and grouped sidebar are not built.

## Design

- **UI:** `HomePage` composed of `home/*` section components, `PageHeader`, state components.
- **Logic:** `lib/home-view.ts` pure helpers (kpis, attention items, start tiles) with tests.
- **IPC:** none new (`generations:list`, `collections:list`, `brand:list`, `storage:usage`, `modules:list`).

## Out of scope

- Search, new data.

## Tasks

- [x] home-view helpers (tests first)
- [x] Home sections
- [x] Wireframe comparison

## Open questions

- None.

## Verification (2026-12-09)

- Compared the running Home with `docs/wireframes/index.html#dashboard` (screenshots `home.png`, `wireframe-dashboard.png`): same sections and order. Differences by design: no search field, sidebar and page names unchanged (owner directive); Needs attention is hidden because every module and Claude are healthy on this machine, so it was not seen live (unit-tested).
