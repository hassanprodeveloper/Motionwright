---
id: 007
title: Quality guardrails and styles
status: draft # draft | approved | in-progress | done
---

## Goal

The user picks a style with a preview, the agent receives that style's guidance, and every composition is checked before rendering (one automatic fix pass) so output does not look generic; the result shows a short checks summary.

## Rules taken from ADRs (not open)

ADR 0003: Style pack and Design guard are capabilities behind interfaces with a contract test; knowledge modules are text and cannot break the build. ADR 0005: no non-commercial or unverified-licence content is shipped; every borrowed item is credited in `NOTICE` and recorded in its manifest (Lemo-Opuscar prompts are excluded). ADR 0001: code decides, the model proposes. Roadmap slice 7: lint on every composition before render, then one automatic fix pass; style dropdown; checks summary on each result. Vision principle 4: no AI slop.

## Verified facts about Hyperframes 0.10.25 (run for real, 2026-12-09)

- `hyperframes lint <dir> --json` prints `{ok, errorCount, warningCount, infoCount, findings:[{code, severity, message, fixHint?, file?, line?}]}`. It reports real problems (for example `missing_timeline_registry` is an error) and also Studio-only notes (`studio_*` codes, warnings). Exit code is not relied on; the JSON is.
- A `hyperframes check` command also exists (lint + runtime validation + layout inspection in a browser). Not used in this slice; recorded as a later upgrade.

## User stories

- As a creator, I want to choose a style and see what it looks like, so that the result matches my taste.
- As a creator, I want the app to catch ugly or broken output before I wait for a render.
- As a creator, I want a short note on what was checked, so that I trust the result.

## Acceptance criteria

- [ ] Style packs are folders `resources/styles/<id>/` with `pack.json` (`StylePack`: id, name, description, three swatch colours, licence, source) and `guide.md` (guidance text). The loader validates with Zod, skips invalid packs with a logged reason, and caps each guide at 3000 characters (tested).
- [ ] The start form's Style select lists "No preference" plus every pack, each option showing its swatch strip and one-line description (drawn by the app, no images). The chosen id is saved in settings.
- [ ] `update_settings` rejects an unknown style id with a tool error; changing the style later is allowed (it is an editable setting).
- [ ] The selected pack's guide is added to the context on every turn (inside the 6000-character context cap, newest feedback still wins space; tested). No style means no guide.
- [ ] `DesignGuard` capability (`check({compositionDir, canvas, kind}) -> Finding[]`) with `FakeGuard`; one contract suite runs against `FakeGuard`, `HyperframesLintGuard` and `CraftGuard`.
- [ ] `HyperframesLintGuard` runs `hyperframes lint --json` through the same Electron-as-Node launch as the renderer; maps findings; drops `studio_*` and info findings; parser test on recorded output.
- [ ] `CraftGuard` (own code, static HTML and CSS, no browser) flags: text smaller than 2.5% of canvas height (error below 1.5%), more than 2 font families, low contrast between a literal text colour and the literal background (ratio under 3), emoji used as icons, and the generic default gradient pair purple-to-blue. Each rule has a failing and a passing fixture.
- [ ] Lint-then-fix: the `render` tool runs the guards first. Error findings on the first call return a tool error listing them with fix hints and no render happens (the one automatic fix pass); on the next `render` call the render proceeds even if errors remain, and remaining findings are shown as notes. Warnings never block. A guard that crashes or times out (20 s) is skipped with a note, never fails the build (tested).
- [ ] The draft `result` block carries `checks` (`errors`, `warnings`, `fixed`, up to 5 messages). The UI shows "Checks passed", "Fixed 2 issues automatically" or "3 notes", expandable. `checks` is also saved in `version.json`.
- [ ] System prompt build rules mention the style guide and the checks; a prompt test asserts it. The agent still has no new tool (tools list unchanged).
- [ ] Covered by tests with `FakeAgent`, `FakeRenderer`, `FakeGuard`; manual run in the real app: pick each style, see a lint fix pass happen on a deliberately broken composition, read the summary.

## Design

- **Knowledge loader:** `src/main/knowledge/styles.ts` (+ `index.ts` exports `listStyles`, `styleGuide(id)`). Packs live in `resources/styles/`. Also a `NOTICE` section stub is not written here (slice 18).
- **Guards:** `src/main/guard/port.ts`, `fake.ts`, `contract-suite.ts`, `hyperframes-lint.ts`, `craft.ts` (rules in `craft-rules/*.ts`, one file per rule), `run.ts` composes them with timeout.
- **Build:** `build/session.ts` (the `render` tool) calls `guard/run.ts` before the queue and tracks the fix-pass flag per composition; `build/run.ts` attaches `checks` to the result block and `versions/store.ts` writes them to `version.json`.
- **Schemas:** `StylePack`, `Finding`, `Checks` in `src/shared/style.ts` and `src/shared/checks.ts`; `Version.checks` optional; `result.checks` optional; form `select` option gains optional `description` and `swatch`.
- **IPC:** none. The start form is built in main; checks travel inside blocks.
- **UI:** `FormBlock` style option preview (swatch strip), `ChecksSummary` inside `ResultBlock` (Astryx; read `docs/UI-ASTRYX.md`).

## Touches (for the orchestrator)

- Shared: new `src/shared/style.ts`, `checks.ts`; **`src/shared/blocks.ts`**, `src/shared/version.ts`. No change to `ipc/contract.ts` or `agent-tools.ts`.
- Main: new `src/main/knowledge/`, new `src/main/guard/`, `resources/styles/`, **`build/session.ts`**, `build/run.ts`, `versions/store.ts` (writes `checks`), `generations/context.ts`, `chat/start-form.ts`, `agent/tools.ts` (style id validation in `update_settings`), **`agent/system-prompt.ts`**
- Renderer: `components/blocks/FormBlock.tsx`, `components/blocks/ResultBlock.tsx`, new `ChecksSummary.tsx`. Not `Shell.tsx`.
- Not touched: `handlers/index.ts`. May need `package.json` only if the orchestrator wants a CSS parser (this spec uses none: CraftGuard reads inline `<style>` with simple parsing).

## Out of scope

Impeccable, Hallmark and OpenDesign craft-guide adapters (need a licence check and a verified interface first; they plug into the same `DesignGuard` or style-pack folder later), `hyperframes check` with browser inspection, vision-model review of rendered frames, custom user styles, brand kit styles (10), kind-specific guards for image, slider and PDF (9).

## Tasks

- [ ] Docs: record licence status of iArt motion-skills and stickman-video-director (researcher, official repos only); ADR 0005 note
- [ ] Schemas: `StylePack`, `Finding`, `Checks`, version and result `checks`, select option preview fields + tests
- [ ] Style loader, two original packs ("Clean motion", "Stickman") and tests (invalid pack skipped, cap)
- [ ] Context includes the style guide; `update_settings` validates style id; start form options from packs + tests
- [ ] `DesignGuard` port, `FakeGuard` and contract suite
- [ ] `HyperframesLintGuard`: argv, JSON parser on recorded output, filters + tests
- [ ] `CraftGuard` rules, one file per rule + fixtures and tests
- [ ] Guard runner with timeout and crash isolation + tests
- [ ] Lint-then-fix in the `render` tool; checks saved on the version and the result block + tests
- [ ] System prompt rules for style and checks + prompt test
- [ ] UI: style option preview in `FormBlock`
- [ ] UI: `ChecksSummary` in `ResultBlock`
- [ ] Manual run in the real app with the real CLI; mark spec done

## Decisions taken (for owner review)

1. **First two packs are written by us (original text)** and named "Clean motion" and "Stickman", because the upstream licences are unverified (ADR 0005). If a licence check allows it, the upstream packs drop into the same folder format later.
2. **Impeccable and craft-guide adapters are deferred.** Their interface and licence are unverified; the roadmap's "adapters" become a follow-up. The Design guard interface is ready for them.
3. **Structural lint uses Hyperframes' own `lint`;** design rules (size, fonts, contrast, emoji, generic gradient) are our own static code so they are testable without a browser.
4. **One automatic fix pass, then render anyway** with remaining findings shown as notes, so a strict rule can never trap the user.
5. **Only errors block the first render;** warnings and `studio_*` findings never do.
6. **Style preview is a swatch strip plus one line,** drawn by the app, not rendered sample videos (no licensing or size cost).
7. **Style is a plain id stored in settings** and stays editable after the start; unknown ids are rejected.
8. **Guide text is capped at 3000 characters** inside the existing 6000-character context budget.
9. **Guard time limit 20 s;** a crash or timeout is a note, not a build failure.
10. **No new IPC channels,** so this slice does not conflict with 5 and 6 on the contract.

## Open questions

None.
