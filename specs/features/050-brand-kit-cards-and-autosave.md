---
id: 050
title: Brand kit cards, draft cards and auto-save
status: in-progress # draft | approved | in-progress | done
---

## Goal

The brand kits page shows every kit and every unfinished draft as one kind of card in one grid, and a kit made with the assistant saves itself as soon as it is complete, so nobody has to press Save.

## Note on process

This slice was built from direct requests in chat before the spec existed (breaks the spec-first rule). This spec records what was built and the decisions in it; it is for the owner to review and correct.

## Prior art (ADR 0018)

Not searched on GitHub: this is a restyle of existing Astryx components and a change to our own session logic, so no open-source repo does "the same feature". The card layout follows a reference screenshot the owner supplied (a third-party product, layout only; no code or assets copied). Icons: Astryx has no plus or clip glyph, so the existing `NEW_ICON` (our own SVG in `NavIcons.tsx`) is reused.

## User stories

- As a user, I see my kits as cards with a logo tile, name, description, colour dots and the update date, up to 4 in a row on a wide window and fewer as it narrows.
- As a user, I see unfinished drafts in the same grid with a "Draft" badge, and the page tells me drafts cannot be used in a video yet.
- As a user making a kit with the assistant, I never press Save: once every required value is set the kit exists and later edits update it.
- As a user, I attach files from a plus button at the bottom of the message box.

## Acceptance criteria

### Kit card (`BrandCard`)

- [x] Logo tile (muted background even without a logo), name (max 2 lines), style (1 line), a "⋯" menu with Edit, Improve with AI, Duplicate, Delete.
- [x] Tone shown as the description (max 3 lines), a divider, round colour dots (main, accent, background, text), "Updated Dec 01, 2026".
- [x] Cards share a minimum height so a kit with no description matches one with a description.
- [x] Grid: each card at least 260 px wide, at most 4 columns, reflowing 4, 3, 2, 1 with the window.
- [ ] Website address line under the name (in the reference). **Not done:** the kit has no URL field. Needs a schema change (spec 010) and filling it from the site during the chat; see Open questions.

### Draft cards (`BrandDraftCard`)

- [x] Each unfinished session is a card first in the grid, same size, with a "Draft" warning badge, name, "Last change" date, Continue and Discard.
- [x] "Drafts in progress" list above the grid is removed.
- [x] Under the page title: "Drafts are still being made and can't be used in a video until you finish them." Shown only while a draft exists.
- [x] A page with only drafts does not show the empty state.

### Auto-save (main, `brand-session/service.ts`)

- [x] When the draft has a name, all five colours and both fonts, the kit is created; later edits (by hand, by logo pick, or by a Claude tool) update the same kit. Never two kits for one session, even with two quick reads (one sync at a time per session).
- [x] Nothing is saved while a required value is missing; the session stays a draft.
- [x] A sync that changes nothing writes nothing (the kit's update date does not move).
- [x] The chosen logo is copied into the kit when picked, and again only when it changes (`syncedLogo` on the session).
- [x] A complete draft leaves the "drafts" list (`list` returns only sessions with no kit yet).
- [x] An improve session (started from a kit) updates that kit as you edit, keeps its voice and style.
- [x] "Back to brand kits" calls `brandsession:leave`: a session that has a kit is closed to the trash; an unfinished one stays as a draft.
- [x] Starting a new session first closes finished sessions left open (page left without Back), so they never fill the open-draft limit.
- [x] Panel: Save kit, Discard and the "why Save is disabled" text are removed; the heading reads "Draft brand kit" until the kit exists, then "Brand kit".

### Composer

- [x] The attach button moves from the top to the footer (left) of the message box and uses a plus icon. Applies to every chat that uses `ChatComposerBar`; the "Apply brief" chip stays in the header.

### Always

- [x] `pnpm check` green.
- [ ] Verified in the running app (card layout at several window widths, a real chat that completes a kit, Back, reopening a draft).

## Design

- **UI:** `BrandCard`, `BrandDraftCard`, `ColorDots`, `BrandPage` grid (`columns {minWidth: 260, max: 4}`), `KitDraftPanel`, `BrandSessionPage`, `ChatComposerBar`, `AttachMenu`. Astryx `Card`, `DropdownMenu`, `IconButton`, `Badge`, `Divider`, `Grid`.
- **Logic (main):** `brand-session/service.ts`: `syncNow` (create or update), a per-session queue, `view` syncs before reading, `list` filter, `leave`. `draft-ops.ts`: `inputOf(kit)` for the no-change check. Helpers `updatedLabel` and `lastChangeLabel` in `lib/brand-view.ts`.
- **IPC:** `brandsession:save` (output `BrandKit`) replaced by `brandsession:leave` (output void) in `contract-brandsession.ts`.
- **Data:** `BrandSession` gains optional `syncedLogo` (candidate id already copied into the kit). The saved kit schema is unchanged.
- **Known trade-off:** `view` (a read) can write; chosen so every route that changes a draft, including Claude's tools, is covered in one place.

## Out of scope

- Website URL and description fields on kits.
- Colours on draft cards (the draft list holds only name and date).
- Undo of an improve session's live changes.

## Tasks

- [x] 1. Kit card redesign and date helper
- [x] 2. Card size, equal height, 4-column responsive grid
- [x] 3. Draft cards in the grid, subtitle, remove the list
- [x] 4. Auto-save in main, `leave`, remove Save and Discard from the panel
- [x] 5. Attach button to the composer footer with a plus icon
- [ ] 6. Verify in the app, mark done, log to Traject

## Open questions

- Add `url` and `description` to the kit (set from the site read) so the card can match the reference fully?
- Improve sessions now change the kit live with no way back. Keep, or add a "Revert" in the panel?
- Should clicking a kit card open the editor?
