---
id: 032
title: Setup polish (StatusDot and MetadataList)
status: done # draft | approved | in-progress | done
---

## Goal

Tool rows on Setup read like the incident-console list: a `StatusDot` for state, then a `MetadataList` of real facts (size, version, licence). No invented queue or activity.

## Prior art

- Template `incident-console` (Astryx 0.7.19 page templates, MIT, Meta Platforms; ADR 0018). Taken: `StatusDot` severity marks and `MetadataList` detail. Not taken: the incident list, search, filters, inspector panel and `BottomSheet`: there is no render queue (that stays in chat), and Setup lists a handful of tools.

## Acceptance criteria

- [x] Each tool shows a dot (ready green, missing amber, broken red, installing pulsing accent, unavailable grey) with its state as text.
- [x] Size, Version and Licence appear in a `MetadataList`; the purpose is one supporting line; bundled tools say "Included with the app".
- [x] Install, Repair, Cancel buttons and download progress are unchanged.
- [x] Verified in the real app (Setup page, all tools ready).

## Design

`lib/modules-view.ts` (`moduleDot`, `moduleMeta`, tested), `components/ModuleRow.tsx`.
