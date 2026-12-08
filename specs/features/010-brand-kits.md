---
id: 010
title: Brand kits
status: draft # draft | approved | in-progress | done
---

## Goal

The user creates, edits, duplicates and deletes brand kits (colours, fonts, logo, style, voice, tone), picks one in the start form, and the agent uses it in the composition; with no kit, a short form asks the basics and offers to save them as a kit.

## Rules taken from ADRs (not open)

ADR 0002 and 0009: kits and their assets are plain files on the user's machine, full create, read, update and delete, and deleting something others depend on first says what depends on it. ADR 0009 and 0010: a generation must not change because a kit changed or was deleted, so a generation holds its own copy (snapshot) of the kit it uses. ADR 0011: the first message is the app's settings form; with no kit the agent asks the basics (colours, fonts, tone) as a short form, not a long chat; forms and buttons are drawn by the app; the agent acts only through app tools and the tool layer validates every setting. ADR 0003: kits are a domain service in `src/main/brand`, not a capability. ADR 0005: no font or logo is bundled; the user supplies their own. ADR 0001: code decides, the model proposes (AI-assisted kits are slice 12, not here). Roadmap slice 10. Glossary: **Brand Kit** is colours, fonts, logo, style choice and a voice.

## Facts to verify in task 1 (one real Hyperframes run)

- A local `.woff2` loaded with `@font-face` (`url(brand/fonts/heading.woff2)`) and a local `.png` and `.svg` in `<img>` inside the composition folder render correctly. CSP of the app is not involved because compositions render in Hyperframes' browser. Note: `index.html` of the app has `font-src` unset and `default-src 'self'`, so the editor live preview loads fonts through `app-media://` only if ADR 0016 allows it (see Open questions 1).
- Version snapshots copy the whole `composition/` folder, so `composition/brand/` is part of every version and roll back restores it.

## User stories

- As a creator, I want to save my brand once, so that every video looks like mine.
- As a creator, I want to see a live preview while I edit a kit, so that I know what I am saving.
- As a creator, I want to pick a kit when I start, and still change colours in the chat.
- As a creator without a kit, I want to answer two or three quick questions and keep the answers as a kit.
- As a creator, I want to delete a kit without breaking videos I already made.

## Acceptance criteria

- [ ] **Schema:** `BrandKit {id (uuid), name (1 to 60), colors {primary, secondary, accent, background, text} (each `#rrggbb`), fonts {heading, body} (each `{family (1 to 60), asset?}`), logo ({file, width, height} or null), style (style pack id or null), voice ({id, speed 0.5 to 2} or null), tone (0 to 200 chars), createdAt, updatedAt}`. Stored as `<data>/brand-kits/<id>/kit.json` plus `assets/`. Zod everywhere; at most 50 kits.
- [ ] **Store:** list (newest first), get, create, update, duplicate ("Copy of X", assets copied), delete. Writes are atomic. A folder with an invalid `kit.json` is skipped from the list with a logged reason and never crashes (tested).
- [ ] **Assets:** the main process opens the file dialog (renderer never touches files). Logo: png, jpg, webp or svg, at most 5 MB. Font: ttf, otf or woff2, at most 5 MB, one per role. The type is checked by file content, not by name; an svg containing `<script` or `on...=` attributes is rejected with a plain reason. Files are copied into the kit's `assets/`; the original is untouched; replacing or clearing an asset removes the old file (tested with fakes).
- [ ] **IPC:** `brand:list`, `brand:get`, `brand:create`, `brand:update`, `brand:duplicate`, `brand:importAsset {id, role}` (opens the dialog; returns the updated kit or null), `brand:clearAsset {id, role}`, `brand:usage {id}` (generation titles using it), `brand:delete {id}`, `brand:assetUrl {id, role}` (a preview URL or null).
- [ ] **UI list and editor:** a "Brand kits" nav item and page show kits as cards (name, colour strip, logo thumbnail, style). The editor has colour inputs, font fields (system font name, or an uploaded font), logo upload, style select (from `listStyles()`), voice select, tone, and a live preview card (name, heading and body sample in the chosen fonts and colours, logo). Invalid hex or an empty name disables Save and says why.
- [ ] **Delete:** the dialog states how many generations use the kit and that they keep their own copy and look the same; confirming deletes the folder to the global trash. Slice 15 adds collections to the same `brand:usage` result (the function takes a list of dependents providers).
- [ ] **Start form:** a "Brand kit" select (first field) lists "No brand kit" and every kit (name, colour strip). The Style and Voice selects get a "From brand kit" option when at least one kit exists. On submit the chosen id goes to `brandKitId`; "From brand kit" resolves to the kit's style or voice, or to the old default when the kit has none (tested).
- [ ] **Snapshot:** when a generation gets a kit (start form or later), code copies `kit.json` to `<generation>/brand.json` and the assets to `<generation>/composition/brand/` (`logo.<ext>`, `fonts/heading.<ext>`, `fonts/body.<ext>`). Changing or deleting the kit later does not touch it. Switching kit replaces the snapshot (the only way it changes).
- [ ] **Agent:** the context adds a "Brand kit" block (name, five colours, font families, logo path and size, tone, voice, style) only when a kit is set, inside the 6000-character cap, newest feedback still wins space (tested). `update_settings` accepts `brandKitId` (an existing kit id or null) and a bad id is a tool error that names the known kits. The system prompt tells the agent to use the kit's colours and fonts exactly, reference the logo only through an `<img>` tag with the relative path, load fonts with `@font-face` from `brand/fonts/`, and never inline an svg; a prompt test asserts it.
- [ ] **No kit:** the tool `ask_brand_basics` (no input) shows the app-drawn form `brand-basics` (primary and accent colour, heading and body font, tone, "Save as a brand kit" toggle with a name field). The agent is told to call it once when the generation has no kit and the user has not given colours. On submit, `apply.ts` validates the values, writes a snapshot, and when the toggle is on also creates a kit and sets `brandKitId` (tested with `FakeAgent`). Invalid values come back as a form error, not a crash.
- [ ] Covered by tests with `FakeAgent` and a fake file dialog; manual run in the real app: create a kit with a real font and logo, start a video with it, see the logo and font in the draft, delete the kit and keep playing the old draft.

## Design

- **Schemas:** `src/shared/brand.ts` (`BrandKit`, `BrandKitInput`, `BrandAssetRole = 'logo' | 'heading-font' | 'body-font'`, `BrandSummary`); `GenerationSettings.brandKitId` already exists; `EditableSettings` gains `brandKitId`.
- **Main:** `src/main/brand/store.ts` (CRUD, atomic), `assets.ts` (import, content sniffing, clear), `snapshot.ts` (kit to generation folder), `usage.ts` (dependents), `context.ts` (text block for the prompt), `wire.ts`. `chat/start-form.ts` builds the kit select from the store. `chat/apply.ts` handles `brand-basics`. `ipc/handlers/brand.ts`.
- **IPC** (`src/shared/ipc/contract.ts`): the ten channels above.
- **UI:** `BrandPage` (cards, "New kit"), `BrandEditor` (form plus `BrandPreview`), `BrandDeleteDialog`, `lib/brand-view.ts` (pure: colour validation, preview style, labels), `lib/use-brand.ts`. Astryx: read `docs/UI-ASTRYX.md`, check `docs/wireframes/index.html` for the brand screens.
- **Data:** see the schema; the generation folder gains `brand.json` and `composition/brand/`.

## Touches (for the orchestrator)

- Shared: new `src/shared/brand.ts`; **`src/shared/ipc/contract.ts`** (10 channels; 008 and 011 also edit), **`src/shared/agent-tools.ts`** (`ask_brand_basics`; 008 and 011 also edit), `src/shared/generation.ts` (`EditableSettings.brandKitId`; 007 to 009 and 011 edit it).
- Main: new `src/main/brand/`, new `ipc/handlers/brand.ts`, **`ipc/handlers/index.ts`**, `src/main/index.ts` (wiring), `agent/tools.ts` (id validation, `ask_brand_basics`), `agent/mcp-server.ts` (`shapeOf` field list), `agent/tool-descriptions.ts`, **`agent/system-prompt.ts`**, `generations/context.ts`, `chat/start-form.ts`, `chat/apply.ts`, `generations/store.ts` only if the snapshot path helper is added there (prefer `brand/snapshot.ts`).
- Renderer: **`components/Shell.tsx`** (nav item and route; 008 and 011 also edit), new `BrandPage.tsx`, `BrandEditor.tsx`, `BrandPreview.tsx`, `BrandDeleteDialog.tsx`, `lib/brand-view.ts`, `lib/use-brand.ts`. `StartDialog.tsx` is not touched.
- Not touched: `build/*`, `blocks.ts`, `media/serve.ts` unless Open question 1 is answered "serve kit assets through `app-media://`", then `media/serve.ts` (+ test; 006, 008 and 009 also edit).
- Dependencies: none new.
- Conflicts: 011 (`contract.ts`, `agent-tools.ts`, `generation.ts`, prompt, tool list, `Shell.tsx`, `handlers/index.ts`, `main/index.ts`); 008 (same files plus `start-form.ts`, the voice list the kit editor shares). Land the schema tasks of 010 and 011 in one early wave, one owner per shared file; the new-folder tasks (store, assets, snapshot, UI) are disjoint and can run in parallel.

## Out of scope

AI-assisted kits (logo palette, website capture, description to kit: slice 12), collections inheriting a kit (15), kit templates or sharing and export of a kit, more than five colour roles, font files from the web or a font picker for system fonts, logo variants (light and dark), design brief (14), the kit's voice being checked against the voice library (008 adds the check; until then the id is a plain string and the editor offers the one preset the start form offers), re-syncing a generation when its kit changes.

## Tasks

- [ ] Facts (one real Hyperframes run): local font, png and svg in a composition; `composition/` copied into versions; ADR 0016 note if the preview needs `app-media://`; ADR 0005 note that fonts and logos are user-supplied
- [ ] Schemas: `BrandKit`, input, asset roles, `EditableSettings.brandKitId`, ten `brand:*` channels + tests
- [ ] Kit store (CRUD, duplicate, atomic write, invalid kit skipped, 50-kit cap) + tests
- [ ] Asset import and clear (sniffing, size limits, svg check, fake dialog) + tests
- [ ] Usage (dependents provider list) and delete to trash + tests
- [ ] `brand:*` handlers and wiring + tests
- [ ] Snapshot into the generation (`brand.json`, `composition/brand/`) and replace on switch + tests
- [ ] Context block, `update_settings` id validation, mcp field list + tests
- [ ] Start form kit select, "From brand kit" resolution, apply on submit + tests
- [ ] `ask_brand_basics` tool, `brand-basics` form and its save-as-kit handling + tests with `FakeAgent`
- [ ] System prompt brand rules and tool description; prompt, tool-list and spawn-argument tests updated
- [ ] UI: `lib/brand-view.ts` and `use-brand.ts` + tests
- [ ] UI: Brand page, nav item and kit cards
- [ ] UI: editor with live preview and asset upload
- [ ] UI: delete dialog with usage
- [ ] Manual run in the real app with the real CLI; mark spec done

## Decisions taken (for owner review)

1. **A generation owns a copy of its kit** (`brand.json` plus `composition/brand/`), so editing or deleting a kit never changes a finished or running generation, and versions and roll back stay self-contained (ADR 0009, 0010). A kit edit does not update existing generations; re-sync is a later feature.
2. **Five fixed colour roles and two font roles** (heading, body), not a free list: enough for the agent to follow exactly and simple to preview.
3. **Fonts are system names or an uploaded file, never fetched from the web;** compositions stay offline-safe. Uploaded fonts are the user's responsibility (see Open questions 2).
4. **Logo formats png, jpg, webp, svg;** svg is used only through `<img>` and rejected when it holds scripts, so it cannot run code.
5. **File type is checked by content,** not extension; 5 MB cap each.
6. **No index file:** kits are listed by scanning `brand-kits/` (at most 50), as the gallery does; a broken kit is skipped.
7. **The "no kit" questions are an app-drawn form** opened by a no-input tool `ask_brand_basics`, so the answers need no model tokens and saving a kit is the user's explicit toggle, never the agent's decision (ADR 0011).
8. **The agent may switch the kit** through `update_settings` (validated id), because "apply to anything they make" includes asking in chat; the snapshot is replaced.
9. **Style and voice in a kit are defaults:** "From brand kit" in the start form resolves them; the user can still pick another.
10. **Delete goes to the global trash** (same as generations) and the dialog says nothing breaks. Collections (15) add to the dependents list.
11. **Kit voice is a plain id for now** and is checked against the voice library once 008 lands.

## Open questions

1. **Live preview and fonts in the app window.** The renderer CSP only allows `app-media:` for images and media; an uploaded font in the live preview needs either a `font-src app-media:` addition to the CSP in `src/renderer/index.html` and a served path for kit assets, or a preview that falls back to the system font. Recommended default: add `font-src app-media:` and serve `brand-kits/<id>/assets` through the existing protocol with the same path jail (an ADR 0016 amendment, small). Needs owner approval because it changes the CSP.
2. **Font licensing.** Users may upload fonts they may not have rights to embed in a video. Recommended default: no font is bundled or hosted by us, the upload dialog states "use fonts you have the right to use", nothing leaves the machine. Owner to confirm the wording is enough.
3. **Does the agent see the logo image?** The agent has no file or image tools, so it gets only the logo's size and path. Recommended default: yes, that is enough for placement; looking at the logo is not in v1.
