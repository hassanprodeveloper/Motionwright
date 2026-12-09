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

## Acceptance criteria

- [ ] `BrandSessionPage` renders `ChatLayout` with `ChatBody` and the draft panel beside it (`KitDraftPanel` in a resizable column; a slide-over on a narrow window). No Brief form and no separate Message box.
- [ ] The empty state asks "Describe the brand or what to change"; a website address can be pasted in the message (the agent calls `read_site_brand`).
- [ ] Brand chat supports the queue (shared `inbox`), `questions` messages (shared validation, `answers` card, supersede) and `attachments:*` staging for this session id. A dropped image is stored as a logo candidate and offered to `analyze_logo`.
- [ ] `ask_questions` is allowed in the brand scope; `show_choices` and `show_form` stay for old chats. The brand prompt follows the main rules (infer first, one batched card of at most 4, recommended first with a reason, stop and wait).
- [ ] Live activity, tool labels, error and retry blocks match a generation chat (same `TurnView`).
- [ ] Research switch in the header (app switch plus session switch); `read_site_brand` still obeys it, the SSRF guard and robots rules.
- [ ] The brand agent states a one-line brand strategy (category, audience, personality, core metaphor) before proposing, and every logo concept names its method and metaphor in its `idea` line.
- [ ] Tools `propose_logo` (SVG text, checked then stored as a logo candidate), `audit_logo` (live text, raster images, filters, more than 3 colours, details under 2 px at 16 px, off-centre, empty) and `preview_logo` (PNG of the concepts at 512, 64, 32 and 16 px, one-colour; shown in the chat as an image block). Brand-scope only.
- [ ] The agent stops at the concept checkpoint (3 concepts, one line each, a recommendation) and builds nothing more until the user picks one. A picked concept appears in the draft panel's logo slot and can be replaced by an upload.
- [ ] Logo colours come only from the draft palette, black, white or grey (ADR 0001); an SVG with other colours is refused with the allowed list. SVG is sanitised (no script, no external references) before storing; saved with the kit through the spec 010 asset import.
- [ ] No real brand's logo is read or traced; the reference library is not bundled.
- [ ] Locked rules unchanged: every colour from code or the user, contrast check in `propose_kit`, no save tool, no render tools, session never listed in the gallery.
- [ ] Old brand sessions (with the Start form block) still open and read correctly.
- [ ] `pnpm check` green; verified in the running app with one real Claude turn.

## Design

- **Reuse (ADR 0018):** no new library. Extract what `ChatPage` shares (layout, `ChatBody`, composer, `useChat`, `useAttachments`) so `BrandSessionPage` composes it; do not copy.
- **UI:** `BrandSessionPage` becomes `Layout` + `ChatBody` + `KitDraftPanel` column; a small `BrandChatHeader` (title, research switch, Back). Panel logic stays in `use-brand-session.ts`.
- **Logic (main):** make `createBrandChat` reuse `createInbox`, `applyQuestions`/`supersede` and attachment refs from `chat/` instead of its own send path; stop writing the `brand-start` form for new sessions. Update `brand-kit-prompt.ts` and the scope list in `brand-session/tools.ts`.
- **IPC:** no new channel (`chat:*`, `attachments:*`, `settings:*` already take a session id); `attachments:*` handlers must resolve brand session ids (to confirm in task 1).
- **Data:** same `chat.ndjson` in the session folder; no schema change.

## Out of scope

- Full identity systems (lockups, guidelines, favicon sets, presentation boards): a later spec once the logo works. AI image generation of logos.
- Planning blocks, rendering or versions for brand kits; video or still generation from the session; changing the saved kit schema (spec 010).

## Tasks (vertical slices, one commit per task)

- [ ] 1. Chat page parity: `BrandSessionPage` on `ChatBody` + side panel, brand chat accepts queued messages and shows live activity (tests first)
- [ ] 2. Questions card: `ask_questions` in brand scope, `questions` user messages, prompt update
- [ ] 3. Logo by drop or paste: attachments for brand sessions feed the logo candidate and `analyze_logo`
- [ ] 4. Logo design: `propose_logo`, `audit_logo`, `preview_logo`, logo guidance in the prompt, checkpoint, SVG sanitiser, panel slot (tests first)
- [ ] 5. Research switch and header; narrow-window drawer for the draft
- [ ] 6. Verify in the app, docs, mark done, log to Traject

## Open questions

- Logo output is SVG only (matches the skill, crisp at any size). Is that fine, or should a PNG also be exported for the kit? (Proposed: store both: SVG plus a 1024 px PNG from the app renderer.)
- Should I list the MIT notice in a new `docs/THIRD-PARTY.md` if none exists? (Proposed: yes.)
- Keep the optional "website address" field somewhere, or is pasting the address in the message enough? (Proposed: enough.)
- Should "Improve with AI" on an existing kit start with a first message already sent ("Improve this kit"), or the empty state? (Proposed: empty state with the kit summary shown in the draft panel.)
