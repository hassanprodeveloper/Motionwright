---
id: 057
title: Port brand palette, tint scale, fonts and kit drafts to the harness
status: approved
---

## Goal

The brand-kit work merged on `main` (PR #6/#7, archived specs `specs/archive/main/048`, `049`, `050`) works on the harness: the agent suggests palettes and tint scales made by code, picks licence-safe fonts, shows palette and font cards, and kits made in a chat appear as drafts and save themselves when complete.

## User stories

- As a creator, I want the agent to suggest brand colours from my industry, mood or a colour I like, with contrast and colour-blindness checked, instead of asking me for hex codes.
- As a creator, I want to pick fonts the agent proposes, only ones I may legally use, and have them installed for my kit.
- As a creator, I want an unfinished kit to show as a draft card and a finished one to save itself.

## Acceptance criteria

**Palette (port of archive 049)**
- [ ] AC-1: the pure palette code moves from `origin/main:src/main/brand-session/palette-gen/**` to `src/main/brand/palette/**` unchanged in behaviour (suggest, harmony, scheme, contrast-fit, vision, mood, tint-scale, avoid, keep, variants, warning-note, industry table), with its tests; no old-chat imports.
- [ ] AC-2: tool `brand_suggest_palette` (brand-kit pack) with the archive 049 input (`mode` industry | harmony | seed | mood | keep, seeds ≤ 3, harmony, mood, variant light | dark | both, industry, attributes, audience, usage, avoid, count 1–3). Every colour comes from code; every palette passes contrast or is adjusted or dropped; a user seed is kept exactly; the colour-blindness gate warns on the card.
- [ ] AC-3: tool `brand_tint_scale` gives a 50–950 scale from one kit colour as a palette option; never saved by itself.
- [ ] AC-4: chat block `palette-options` (≤ 3 palettes: swatches, name, reason, contrast badges, warning, "Use this palette"). The button applies by palette id through IPC; the main process looks the palette up (the renderer never sends hex codes, ADR 0001).
- [ ] AC-5: the brand-kit skill text carries the archive guidance: ask first with `studio_ask_questions` (≤ 4 questions, recommended first), then suggest; never write a hex code yourself; stop at the palette card.

**Fonts (port of archive 048/049 font parts)**
- [ ] AC-6: `src/main/fonts/**` from main (catalogue of OFL / Apache-2.0 / UFL families, usable-font gate, Fontsource install into the kit folder over HTTPS from cdn.jsdelivr.net, system fonts via `font-list`) ported behind ports so tests use fakes; downloads only when the user picks a font.
- [ ] AC-7: tool `brand_use_font` (`candidateId`, `role` heading | body | both) through the font gate; a font that fails the gate is refused with a plain reason. Font candidates show as a `font-options` chat block with Use buttons (by candidate id).
- [ ] AC-8: IPC `fonts:list`, `fonts:use`, `fonts:addFile` (a user's own font file, checked with fontkit) in `contract-fonts.ts`; kit font fields in the brand kit detail page.

**Drafts and autosave (port of archive 050)**
- [ ] AC-9: a kit being made in a chat is saved as a draft (`status: draft`) as soon as it has a name; the Brand kits page shows kits and drafts as one grid of cards, drafts with a Draft badge, opening the chat that makes it.
- [ ] AC-10: a draft becomes a saved kit by itself once it has a name, 5 colours and 2 fonts (no Save button needed); the chat shows a notice.

**Hygiene**
- [ ] AC-11: deps added with pnpm: `culori`, `@material/material-color-utilities`, `rampensau`, `poline`, `fontkit`, `font-list` (+ types), all MIT/Apache-2.0; NOTICE and `docs/THIRD-PARTY.md` carry main's entries; `resources/brand-kit/LICENSE-*` kept (already ported).
- [ ] AC-12: tool-search eval gets ≥ 10 palette/font requests and stays ≥ 95 % top-5.

## Design

- **Logic:** `src/main/brand/palette/**` (pure), `src/main/fonts/**` (ports for net and fs), tools in `src/main/tools/packs/brand-kit/tools/{palette,tint,fonts}.ts`, a palette registry per session (id → palette) in the session folder so the Use button resolves server side.
- **IPC:** `brand:usePalette { sessionId, paletteId }`, `fonts:*`.
- **Data:** `src/shared/brand-palette.ts` (Palette, PaletteOption), `src/shared/fonts.ts`; chat blocks `palette-options`, `font-options`; `BrandKit.status` draft | saved.
- **UI:** `PaletteOptionsBlock`, `FontOptionsBlock`, font fields, draft card (port from main's renderer, Astryx).

## Prior art

Our own code on `origin/main` (MIT repo), already vetted there: culori MIT, material-color-utilities Apache-2.0, rampensau MIT, poline MIT, fontkit MIT, font-list MIT; ui-ux-pro-max (MIT) industry data; Leonardo rejected (AGPL transitive). Fonts downloaded at run time from Fontsource (OFL/Apache/UFL only), never bundled.

## Out of scope

- `read_site_brand` / `analyze_logo` from the old brand session (harness has `research_fetch_page` + logo pack); revisit if missed.

## Tasks

- [ ] T1 chore(deps): add palette and font libraries, NOTICE and THIRD-PARTY entries (AC-11)
- [ ] T2 feat(brand): port pure palette code with tests (AC-1)
- [ ] T3 feat(tools): `brand_suggest_palette` + palette registry (AC-2)
- [ ] T4 feat(tools): `brand_tint_scale` (AC-3)
- [ ] T5 feat(ui): `palette-options` block and `brand:usePalette` (AC-4)
- [ ] T6 feat(brand): skill guidance (AC-5)
- [ ] T7 feat(fonts): port fonts module behind ports (AC-6)
- [ ] T8 feat(tools,ui): `brand_use_font`, `font-options` block, `fonts:*` IPC, kit font fields (AC-7, 8)
- [ ] T9 feat(brand): drafts, autosave, draft cards (AC-9, 10)
- [ ] T10 test(eval): palette/font requests (AC-12)
