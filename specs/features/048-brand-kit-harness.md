---
id: 048
title: Brand kit session on the main harness
status: in-progress # draft | approved | in-progress | done
---

## Goal

Making a brand kit with AI behaves like making a video or image: the same chat page (live activity, question cards, queued messages, attachments, research switch, stop button) with the draft kit in a side panel, and the same agent rules.

Claude can also **design the logo** with the brand kit, using the open-source logo-design skill.

## Prior art (ADR 0018; checked 2026-12-10 on api.github.com)

| Need                                             | Candidate                                                                                                                                                                    | Licence                                                                                         | Last push  | Choice                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------- |
| Logo design process, SVG craft, testing rules    | `kaankiziltug/logo-design-skill` (about 9k stars; `skills/logo-design/SKILL.md` plus 14 reference files, 9 Python scripts, 1,432-logo reference library)                     | MIT (code and text); the library SVGs are third-party trademarks, **not** MIT (`TRADEMARKS.md`) | 2026-12-07 | **Adapt the text, port the checks, skip the library.**         |
| Brand strategy and art direction for a whole kit | `nexu-io/open-design` → `skills/brandkit/SKILL.md` (repo about 112k stars, Apache-2.0; the skill folder carries its own MIT `LICENSE`, upstream `Leonxlnx/taste-skill`, MIT) | MIT (skill), Apache-2.0 (repo)                                                                  | 2026-12-09 | **Adapt the strategy text; skip the image-generation prompt.** |

- Adopted from `brandkit`: **brand strategy first** (category, audience, personality, core metaphor, what to avoid; the category-to-symbol table), the five logo concept methods (monogram plus meaning, product action, metaphor fusion, negative space, construction geometry), the visual modes (dark developer, security, calm system, editorial, luxury, voice, cultural) as palette and tone guidance, colour discipline (one dominant palette, accents that repeat), tagline style (short, specific) and the anti-generic rules. They shape `propose_kit` (name, palette, tone, style) and the logo concepts, and are written once into `src/main/brand-session/guidance.ts`, merged with the logo-design rules (one text, not two).
- Not adopted from `brandkit`: its output, a generated brand-guidelines **image** (3x3 board) made by an image model. The harness has no image model and spec 048 puts AI image generation out of scope; the kit preview card (spec 010) and the logo concept sheet stay the visuals. A rendered board is a possible later spec.
- Adopted: the workflow (brief, 3 concepts in SVG, tests, **checkpoint where Claude shows concepts, recommends and stops**), plus the rules from `references/` (principles, mark types, svg-construction, testing-checklist, color). Condensed into the brand prompt and the shared guidance file in `src/main/brand-session/`; both licences are listed in `docs/THIRD-PARTY.md` (exists already).
- Not adopted: the 1,432 real-brand SVGs (13 MB, trademarked, and the agent could copy them; a brand kit must never copy another brand, spec 012). Not adopted: the Python scripts as they are (they need Python 3 on the user's computer, which the app does not require, ADR 0015/0017); the few checks that matter (live text, rasters, filters, colour count, tiny details, 16 px legibility) are ported to TypeScript, and previews render in the app's own Chromium.

### Prior art: choosing fonts (checked 2026-12-10, repo landing pages; last-commit dates not checked)

| Need                   | Candidate                                                                                           | Licence                                                                                  | Choice                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Font catalog (offline) | `fontsource/fontsource` (about 6.3k stars; npm package per font, API `api.fontsource.org/v1/fonts`) | MIT repo; fonts mostly SIL OFL 1.1, some Apache-2.0 and Ubuntu Font Licence              | **Adopt.** Bundle woff2 files for headless Chrome; check each package's licence. |
| Catalog fallback       | `google/fonts` (about 20.9k stars; `.ttf`, `METADATA.pb` per family, `tags/`)                       | OFL, Apache and UFL directories; a `cc-by-sa` directory (licence not stated on the page) | **Use as fallback** for category and licence data.                               |
| Font validation        | `foliojs/fontkit` (about 1.7k stars)                                                                | MIT                                                                                      | **Adopt.** Glyph coverage, variable axes, metrics; reads TTF, OTF, WOFF, WOFF2.  |
| Validation alternative | `opentypejs/opentype.js` (about 5.1k stars)                                                         | MIT                                                                                      | Alternative; variable-font support unverified.                                   |
| Pairing data           | `kapishdima/fonttrio` (about 455 stars; `registry.json`)                                            | MIT                                                                                      | **Seed** heading, body and mono pairings.                                        |
| Mood-to-font mapping   | `nextlevelbuilder/ui-ux-pro-max-skill` (`data/*.csv`, 74 pairings with mood and best-for)           | MIT                                                                                      | **Seed** the mood and industry mapping; the only one found.                      |

- Not usable: `py-ranoid/font2vec` (**AGPL-3.0**, so no linking or copying, ADR 0005/0015; the idea of a font embedding for "find similar" is useful), `ericschulman/fontnet` (CC non-commercial, no derivatives), `cuulee/typefont` (MIT, but no sign of maintenance). Google holds patents on visual-similarity font recognition (US10528649).
- Not checked: Fontshare, Bunny Fonts, Open Foundry, `leblanck/TypePear` (another pairing showcase), `fonttools/fonttools` (Python, so build-time only).
- Checked 2026-12-10 with fontkit 2.0.4 (the version already in the lockfile; 3.0.0 hung `pnpm add` here, not investigated): it reads a variable woff2 (Inter: family, `wght` axis) and a macOS ttf, with the OS/2 `fsType` flags, PANOSE and family class (the category comes from these; Inter has none, so it shows no category). The licence name record came back empty on both files, so no licence text is read; `fsType` is readable but not used as a gate yet. Still unverified: which fields the Fontsource API returns (category, weights, languages).
- Gaps, build ourselves: a licence gate (allowlist OFL, Apache-2.0, UFL, from Fontsource or google/fonts data), font-similarity search (fontkit metrics plus Google's category, or the LLM), and our own mood and industry tags on top of the MIT pairing data. Every pairing from fonttrio or ui-ux-pro-max must map to a font we can bundle.

## Findings (today)

- The page `BrandSessionPage.tsx` is a one-off: a "Tell me about the brand" form, a plain Message box and a Send button. It does not use `ChatPage`, `ChatBody`, `ChatTranscript` or `ChatComposerBar`.
- `brand-session/chat.ts` is a smaller copy of the generation chat: no message queue (a send during a turn throws), no `questions` message kind (ignored), no attachments, no `attach/` staging.
- The brand prompt tells the agent to use `show_choices`; the generation agent uses `ask_questions` (spec 027) and the "infer first, batch, recommend" rules from `system-prompt.ts`.
- Tools the brand scope refuses today: `show_plan`, `search_web`, `fetch_page`, `ask_brand_basics`, render tools. Brand-only tools (`analyze_logo`, `read_site_brand`, `propose_kit`) stay.

## User stories

- As a user, I open "Make a brand kit with AI" and see the same chat I know: an empty state, a prompt box with attach, live "Thinking / Reading the site" activity, and a Stop button.
- As a user, Claude asks me pick-style questions in the questions card (recommended option first, stepper, auto-submit) instead of loose choice buttons.
- As a user, I can drop or paste my logo into the chat; it becomes the logo candidate and Claude reads its colours.
- As a user, I can type while Claude works and my message waits in the queue.
- As a user, the draft kit sits in a resizable side panel (like the preview panel) and updates as Claude proposes; Save and Discard stay there.
- As a user, I can ask "design a logo for me": Claude briefs, builds 3 SVG concepts, tests them (16 px, one colour), shows the overview with a recommendation and **stops**; after I pick one it becomes the kit's logo.
- As a user, I can switch web research on or off for this session, like in a generation.
- As a user, I can add my own exported font files (ttf, otf, woff2) in the brand chat from an "Add font" control next to the attach button, by drop or by paste. The font shows in the draft panel and in the kit preview.
- As a user, when I add a font Claude asks me whether it is for the **heading**, the **body** or **both** (one pick-style question, recommended first), then uses it in the draft kit.

- As a user, the Heading and Body font fields in the draft panel are **dropdowns**, not text boxes. The list shows the fonts installed on my computer, then fonts I can add from the catalogue, and at the end "Add another font…".
- As a user, I always know whether a chosen font will work in my videos: "Installed", "Included with the kit" or "Not installed yet: install it, then refresh".

## Acceptance criteria

- [x] `BrandSessionPage` renders `ChatLayout` with `ChatBody` and the draft panel beside it (`KitDraftPanel` in a resizable column; a slide-over on a narrow window). No Brief form and no separate Message box.
- [x] The empty state says "Describe the brand"; a website address is pasted in the message (the agent calls `read_site_brand`).
- [x] Brand chat supports the queue (shared `inbox`), `questions` messages (shared validation, `answers` card, supersede) and `attachments:*` staging for this session id. A dropped image is stored as a logo candidate and offered to `analyze_logo`.
- [x] `ask_questions` is allowed in the brand scope; `show_choices` and `show_form` stay for old chats. The brand prompt follows the main rules (infer first, one batched card of at most 4, recommended first with a reason, stop and wait).
- [x] Live activity, tool labels, error and retry blocks match a generation chat (same `TurnView`).
- [x] Research switch in the header (the app-wide switch; a brand session has no switch of its own); `read_site_brand` still obeys it, the SSRF guard and robots rules.
- [x] The brand agent states a one-line brand strategy (category, audience, personality, core metaphor) before proposing, and every logo concept names its method and metaphor in its `idea` line.
- [x] Tools `audit_logo` (checks an SVG: valid plain SVG, no script, raster, filter or external reference; colours; live text; thin strokes) and `propose_logo` (1 to 3 concepts, all checked or none stored; each is a logo candidate; one `logo-concepts` block in the chat). Brand-scope only. **Changed from the draft:** no `preview_logo` tool; the chat card draws each concept at 160, 64, 32 and 16 px, in one colour and on dark, in the renderer, so no offscreen rendering is needed. The agent checks by the audit, not by sight.
- [x] The prompt makes the agent stop at the concept checkpoint (3 concepts, one line each, a recommendation). A concept is chosen with "Use as logo" on its card or in the panel, which sets the draft logo; an upload still replaces it.
- [x] Logo colours come only from the draft palette, the colours read from the user's logo, black, white or grey (ADR 0001); other colours are refused with the allowed list. Saving goes through the spec 010 asset import, which refuses script in an SVG. **Changed from the draft:** SVG only; the kit has one logo slot (spec 010), so no extra PNG.
- [x] No real brand's logo is read or traced; the reference library is not bundled.
- [x] Locked rules unchanged: every colour from code or the user, contrast check in `propose_kit`, no save tool, no render tools, session never listed in the gallery.
- [x] Old brand sessions (with the Start form block) still open and read correctly.
- [x] `pnpm check` green (2,239 tests), `pnpm build` and `pnpm dev` start without errors.
- [x] The brand chat composer has an "Add font" control (and accepts dropped or pasted font files). Only ttf, otf and woff2 are accepted, checked by content with `sniffFont`; anything else shows "This is not a font file. Use a ttf, otf or woff2 font." and is not stored.
- [x] A font file is stored as a **font candidate** of the session (like a logo candidate): its family name is read from the file (fontkit, MIT, see Prior art), size-capped, and shown as a chip with a live sample in the draft panel.
- [x] After a font is added, the agent calls `ask_questions` once: "Use <family> for the heading, the body, or both?" (options Heading, Body, Both; the recommendation reasoned from the font's category, e.g. display fonts for headings). It does not guess silently and does not ask again for the same font.
- [x] The answer sets `fonts.heading` and/or `fonts.body` in the draft to that family and links the candidate; the draft panel shows "Your file" next to the family. A later `propose_kit` may not replace a role that holds an uploaded font unless the user asks.
- [x] On Save the font files are copied into the kit through the spec 010 asset import (`heading-font` and `body-font` roles), so videos use them the same way as fonts uploaded in the kit editor. "Both" stores the one file for both roles.
- [x] A font the user does not have the right to use is the user's responsibility: the control shows the spec 010 line "Use fonts you have the right to use. Files stay on this computer."; files never leave the computer and are not sent to the model (only the family name and category are).
- [ ] Verified in the running app with a real Claude turn (needs a signed-in Claude; not done in this non-interactive session).
- [ ] **Font picker (task 7).** In `KitDraftPanel` the heading and body fields are dropdowns (Astryx select with search). Groups: "Installed on this computer" (system font families read in the main process, Prior art: `font-list`, MIT, to confirm), "Your fonts" (font candidates of the session), "Catalogue" (Fontsource, OFL and compatible licences only), and last "Add another font…" (opens the file picker; ttf, otf, woff2). Typing is a search filter only; free text is not accepted.
- [ ] **Usable check on accept.** A font is accepted into the draft only in one of three states: (a) installed on this computer (family found in the system list), (b) **embedded**: a file is stored with the kit (own file, or a catalogue font downloaded as woff2, size-capped, licence allowlisted, parsed by fontkit and a glyph check for the letters of the brand name), or (c) refused with the message "<Family> is not installed on this computer. Install it, then press Refresh, or add the font file." The same check runs when the agent proposes a font (`propose_kit`, `use_font`), so Claude cannot put an unusable family in the draft; the tool result tells it which state the font is in.
- [ ] **Install.** Catalogue fonts are "installed" into the kit (state b), not into the operating system: no admin rights, nothing outside the app folder. If a catalogue font cannot be downloaded (offline), the field shows the install message and a Retry button. A font the user wants system-wide is the user's step: the message says how (open the file, press Install in Font Book on macOS; right-click, Install on Windows).
- [ ] Each field shows a badge: "Installed", "Included with the kit" or "Your file". "Suggested: it must be installed on your computer, or upload the font file" is removed. The kit preview and a test render use the same font the badge promises (a render check in tests that the family resolves).

## Design

- **Reuse (ADR 0018):** no new library. Extract what `ChatPage` shares (layout, `ChatBody`, composer, `useChat`, `useAttachments`) so `BrandSessionPage` composes it; do not copy.
- **UI:** `BrandSessionPage` becomes `Layout` + `ChatBody` + `KitDraftPanel` column; a small `BrandChatHeader` (title, research switch, Back). Panel logic stays in `use-brand-session.ts`.
- **Logic (main):** make `createBrandChat` reuse `createInbox`, `applyQuestions`/`supersede` and attachment refs from `chat/` instead of its own send path; stop writing the `brand-start` form for new sessions. Update `brand-kit-prompt.ts` and the scope list in `brand-session/tools.ts`.
- **IPC:** no new channel (`chat:*`, `attachments:*`, `settings:*` already take a session id); `attachments:*` handlers must resolve brand session ids (to confirm in task 1).
- **Data:** same `chat.ndjson` in the session folder; no schema change.
- **Fonts (task 6):** reuse the spec 010 upload path (`sniffFont`, `brand:asset` import) and the logo-candidate store from task 3; add a font candidate kind rather than a second store. Read the family name and category with `fontkit` (MIT, see Prior art; test on a variable font first). IPC: decided in task 6: `attachments:*` is image-only (mime enum), so one new channel `brandsession:addFont` in `contract-brandsession.ts` (name, bytes; main checks the bytes with `sniffFont`, size cap 5 MB, at most 4 fonts per draft). After a successful add the renderer sends a chat message naming the family so the agent asks heading, body or both. The agent gets a new brand-scope tool `use_font` (inputs: candidate id, role `heading | body | both`); code writes the draft, the model never writes a file path.

## Out of scope

- Full identity systems (lockups, guidelines, favicon sets, presentation boards): a later spec once the logo works. AI image generation of logos.
- Planning blocks, rendering or versions for brand kits; video or still generation from the session; changing the saved kit schema (spec 010).

## Tasks (vertical slices, one commit per task)

- [x] 1. Chat page parity: `BrandSessionPage` on `ChatBody` + side panel, brand chat accepts queued messages and shows live activity (tests first)
- [x] 2. Questions card: `ask_questions` in brand scope, `questions` user messages, prompt update
- [x] 3. Logo by drop or paste: attachments for brand sessions feed the logo candidate and `analyze_logo`
- [x] 4. Logo design: `propose_logo`, `audit_logo`, logo guidance in the prompt, checkpoint, SVG sanitiser, panel slot (tests first)
- [x] 5. Research switch and header; narrow-window drawer for the draft
- [x] 6. Own fonts in the brand chat: "Add font" control and drop or paste, font candidates with family read by fontkit, heading/body/both question, `use_font`, panel chip and preview, save through the spec 010 import (tests first)
- [ ] 7. Font picker and usable-font check: system font list, catalogue (Fontsource) download into the kit, dropdowns with badges, refusal message, same check in `propose_kit` and `use_font` (tests first)
- [ ] 8. Verify in the app, docs, mark done, log to Traject

## Open questions

- Logo output is SVG only (matches the skill, crisp at any size). Is that fine, or should a PNG also be exported for the kit? (Proposed: store both: SVG plus a 1024 px PNG from the app renderer.)
- Should I list the MIT notice in a new `docs/THIRD-PARTY.md` if none exists? (Proposed: yes.)
- Keep the optional "website address" field somewhere, or is pasting the address in the message enough? (Proposed: enough.)
- Fonts: one file per role (as spec 010), or several weights per family (regular and bold)? (Proposed: one file per role now; a family with several weights is a later spec, since the kit schema holds one asset per role.)
- Fonts: accept `woff` and `ttc` too? (Proposed: no, same list as spec 010.)
- Should "Improve with AI" on an existing kit start with a first message already sent ("Improve this kit"), or the empty state? (Proposed: empty state with the kit summary shown in the draft panel.)
- Fonts: system font list library: `font-list` (MIT, small, main process) or Chromium `queryLocalFonts()` (no dependency, needs a permission prompt in Electron). (Proposed: `font-list`, after a check of its licence and macOS/Windows/Linux support.)
- Fonts: catalogue size. All of Fontsource (about 1,500 families, downloaded on demand) or a curated list of about 100 popular families first? (Proposed: curated 100 first, same download path, more later.)
