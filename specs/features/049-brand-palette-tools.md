---
id: 049
title: Brand palette tools and colour discovery
status: in-progress # draft | approved | in-progress | done
---

## Goal

In the brand kit chat Claude can **suggest colours** instead of saying "I can only use colours you give me". It asks the right questions first, then calls code tools that generate and check the palettes. Every colour still comes from code (ADR 0001): the model chooses inputs, never hex codes.

## Findings (today)

- Screenshot: the user's kit came out black and white; asked for colour, the agent refused and told the user to find hex codes.
- `propose_kit` only accepts colours the user gave or colours read from a logo or site (`swatches.ts`, `contrast.ts`, `palette.ts`). No tool makes a colour.

## Prior art (ADR 0018; checked 2026-12-10 on api.github.com)

All are used, each for a different job, so the agent covers many kinds of request (user decision).

| Job                                      | Repo                                                                                                                                                                   | Licence                      | Use                                                                                      |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| Full light and dark scheme from one seed | `material-foundation/material-color-utilities` (TS, 2.3k stars)                                                                                                        | Apache-2.0                   | Tonal scheme from a seed (HCT). Library, whole.                                          |
| OKLCH maths, harmony rules, mixing       | `Evercoder/culori` (1.3k stars)                                                                                                                                        | MIT                          | Analogous, triadic, split-complementary, complementary; conversions. Library, whole.     |
| Contrast-targeted roles                  | `adobe/leonardo` (2.2k stars). **Not used**: its npm package pulls `colorparsley` (AGPL-3.0) via `apca-w3`; replaced by a culori lightness search in `contrast-fit.ts` | Apache-2.0 (AGPL transitive) | Text, background, accent hit a target ratio.                                             |
| Industry to seed lookup with reason      | `nextlevelbuilder/ui-ux-pro-max-skill` → `colors.csv` and `ui-reasoning.csv`                                                                                           | MIT                          | About 194 palettes by product type. Data adapted into a typed TS table, with the notice. |
| Mood-driven variety                      | `meodai/rampensau` (TS) and `meodai/poline` (TS)                                                                                                                       | MIT                          | "Surprise me" and gradient-like palettes. Libraries, small.                              |
| Single familiar scales                   | `gka/chroma.js`                                                                                                                                                        | BSD-3-Clause                 | Scales and mixing where culori is awkward. Only if a case needs it (decided in task 1).  |
| Shade scale 50 to 950                    | `bourhaouta/vscode-tailwindshades` (TS)                                                                                                                                | MIT                          | Adapt the shade logic for an optional tint scale.                                        |
| Question list and hard gates             | `fatihaydost/brand-identity-skill`                                                                                                                                     | MIT                          | Text only: intake questions; contrast and colour-blindness checks as gates.              |

No GPL or AGPL repo is linked. Not found: a permissive palette MCP server or questionnaire repo (ideas from 0-star HTML forms with no licence are not copied). Licence text of each repo is re-read before it is added to `docs/THIRD-PARTY.md` and `NOTICE`.

## User stories

- As a user with no colours yet, Claude asks me a few pick-style questions and shows 2 or 3 palettes I can choose from.
- As a user, I can say "more playful", "darker", "something like Stripe but warmer", "keep my blue and add an accent" and get new palettes, not a refusal.
- As a user, I can ask for a light and a dark variant, or a tint scale for one colour.
- As a user, every palette I am shown already passes contrast; I never see a text colour that cannot be read.

## Acceptance criteria

- [ ] Tool `suggest_palette` (brand scope only). Input: `mode` (`industry`, `harmony`, `seed`, `mood`, `keep`), the answers (industry, attributes, audience, usage, light/dark, colours to avoid), optional `seed` colours from the user or a logo, and a count 1 to 3. Output: palettes whose colours are all made by code, each with name, role mapping (main, second, accent, background, text), a one-line reason from the table, and contrast results.
- [ ] Every palette passes the existing contrast checks in `propose_kit` (text on background, accent on background); a failing candidate is adjusted (culori OKLCH lightness search; Leonardo was dropped, see Prior art) or dropped, never shown.
- [ ] A seed the user gave is kept exactly; only other roles are generated. "Colours to avoid" are filtered by hue distance (culori).
- [ ] Colour-blindness gate: the main and accent colours stay distinguishable under protanopia, deuteranopia and tritanopia, or the palette carries a warning shown on the card.
- [ ] Industry table `palette-table.ts` is typed (Zod), has the licence header, and each row keeps its reason text; unknown industry falls back to attribute and mood rules.
- [ ] New block `palette-options` (up to 3 palettes, swatches, name, reason, contrast badges, "Use this palette" button). The button sets the draft palette through the same path as `propose_kit` (ADR 0001 colours-from-code is checked server side by palette id, not by hex sent from the renderer).
- [ ] Tool `tint_scale` (50 to 950 from one kit colour) and variant request (`light` or `dark`) via `suggest_palette` mode `seed`; the result is a palette option, never saved by itself.
- [ ] Prompt guidance (`guidance.ts`): replace "only use colours the user gives" by "ask first with `ask_questions` (infer from the brief, at most 4 questions, recommended first), then call `suggest_palette`; never write a hex code yourself; stop at the palette card".
- [ ] Locked rules unchanged: every colour from code or the user, no save tool, session never listed in gallery.
- [ ] Old sessions still open; `pnpm check` green; bundle impact noted (libraries run in the Electron main process only).
- [ ] Verified in the running app with a real Claude turn (needs signed-in Claude).

## Design

- **Logic (main):** `src/main/brand-session/palette-gen/` split by job: `table.ts` (industry data), `harmony.ts` (culori), `scheme.ts` (material), `contrast-fit.ts` (culori), `vision.ts` (colour-blind check), `mood.ts` (rampensau, poline), `suggest.ts` (composes them). Each file under 150 lines. `tools-palette.ts` wires `suggest_palette` and `tint_scale` into `tools.ts`.
- **Shared:** Zod schemas for the tools and the `palette-options` block in `src/shared/brand-session.ts` and `blocks.ts`.
- **Renderer:** `blocks/PaletteOptionsBlock.tsx` beside `LogoConceptsBlock`.
- **IPC:** none new; the card uses the existing brand session apply path with a palette id.
- **Data:** generated palettes live in the session folder next to candidates (`kind: 'generated'`); the saved kit schema (spec 010) is unchanged.
- **Dependencies:** `@material/material-color-utilities`, `culori`, `rampensau`, `poline`; `chroma-js` and shade logic only if task 1 shows a case needs them. `pnpm-lock.yaml` is changed by `pnpm add` only.

## Out of scope

- Image generation, logo changes (spec 048), colour extraction from photos beyond what `analyze_logo` and `read_site_brand` already do, changing the saved kit schema.

## Tasks (vertical slices, one commit per task)

- [x] 1. Core: `suggest_palette` for modes `seed` and `harmony` with contrast fit (culori, material), tool and prompt rule, tests first
- [x] 2. `palette-options` card with "Use this palette" through the apply path
- [x] 3. Industry table from ui-ux-pro-max (`industry` mode), licence notices
- [ ] 4. Discovery questions in the prompt, "colours to avoid", "keep my colour"
- [ ] 5. Mood mode (rampensau, poline), `tint_scale`, light and dark variants
- [ ] 6. Colour-blindness gate and warnings on the card
- [ ] 7. Verify in the app, docs, mark done, log to Traject

## Open questions

- The industry table adds about 194 rows of data (MIT, from ui-ux-pro-max). Should I include all rows or the 40 or so most common product types first? (Proposed: all rows; it is data only.)
- Should "Use this palette" also fill the kit's name-independent fields only (colours), leaving fonts and tone as they are? (Proposed: yes, colours only.)
- Show 3 palettes by default or 2? (Proposed: 3, the first marked recommended.)
