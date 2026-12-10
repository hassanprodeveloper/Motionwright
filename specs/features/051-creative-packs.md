---
id: 051
title: Creative packs (video, image design, logo, brand kit) and the verify loop
status: draft # draft | approved | in-progress | done
---

## Goal

A creator asks in chat for a video, thumbnail, poster, ad, social post, carousel, PDF post, logo or brand kit, and the agent makes it with four free tool packs, checks it with code plus a contact sheet (max 3 passes), and keeps everything on brand.

PRD: R4 (video, image-design, logo, brand-kit), R6 (quality). ADRs: 0008 (HTML-rendered output), 0020-0023. Workstream W5 of `docs/BUILD-PLAN.md`; synced to **Kernel v2 and lead decisions** (2026-12-11).

## User stories

- As a creator, I want "make me a YouTube thumbnail from this photo" to end in an exported PNG, so that I never pick a flow.
- As a creator, I want a 30 s launch video in my brand rendered as a draft first, then the final MP4 after I approve.
- As a creator, I want several logo concepts, refine one, then export SVG and PNG sizes.
- As a creator, I want a brand kit (palette, fonts, logo, tone, voice, rules) that every later output follows, and a page to view my kits.
- As a creator, I want the agent to catch overflowing text, text under the YouTube timestamp, low contrast and off-brand colours before it shows me.
- As a maintainer, I want each pack to be one folder with a manifest, skill, inputs and stubs, so a new creative tool needs no new pages or IPC.

## Prior art

| Need | Found | Licence | Choice |
|---|---|---|---|
| HTML → video | HyperFrames 0.10.25 (already bundled, ADR 0015) | Apache-2.0 | Reuse; args/progress/failure parsing ported from `src/main/render/**` |
| HTML → PNG/PDF | Chrome headless shell (downloaded module `browser`) | BSD-3 | Reuse; plan/flags/page-copy ported from `src/main/still/**` |
| Static design checks | Our `src/main/guard/craft-rules/**` (contrast, font families, small text) | own | Port into `src/main/verify/checks/**`; layout checks (overflow, safe area) measured in Chrome instead of parsed CSS |
| Verify loop | MoVer (arXiv 2502.13372), MatPlotAgent, Idea2Img (`docs/research/harness-engineering-guidance.md` V1-V7) | papers | Idea only: deterministic checks first, then an image the model looks at; budget 3 (product decision) |
| Colour contrast | WCAG 2.x formula | W3C | Re-implemented (20 lines); no dependency |
| Contact sheets | ffmpeg frame grab + a static HTML grid screenshotted by Chrome | LGPL (separate program, ADR 0015) | No new npm deps |

## Acceptance criteria

Each criterion has tests named `AC-n …`. Files: `P` = passes now (`*.test.ts`), otherwise `*.pending.test.ts(x)`.

Packs and manifests (`src/main/verify/packs.test.ts`, P)
- [ ] AC-1 `video`, `image-design`, `logo`, `brand-kit` each export `pack: PackDefinition`; the pack manifest parses (tier free, 1.0.0) and every tool manifest parses as ToolManifest (1.0.0, core false, risk local, own pack id, summary ≤ 160, a plain-words `label`).
- [ ] AC-2 Tool names use the pack prefix = pack id up to its first hyphen (`video_`, `image_`, `logo_`, `brand_`), are unique, and are exactly: video_write, video_render_draft, video_render_final, video_verify · image_write, image_export, image_verify · logo_create, logo_refine, logo_export, logo_verify · brand_create, brand_update, brand_get, brand_list, brand_apply.
- [ ] AC-3 `async` is true exactly for video_render_draft, video_render_final, image_export, logo_export; `requires` names the modules (render: hyperframes, browser, ffmpeg, ffprobe; video_verify: ffmpeg, browser; image_export/image_verify/logo_export/logo_verify: browser; writing tools and brand tools: none).
- [ ] AC-4 One runner per job kind: `video.render` (render lane), `image.export` (still), `logo.export` (still); kinds match `Job.kind`; payloads are strict.
- [ ] AC-5 Each skill is ≤ 6000 chars and carries its specialised rules (composition contract and motion timing; thumbnail/poster/ad/social/carousel/PDF rules; logo principles and SVG rules; kit enforcement).

Schemas (P)
- [ ] AC-6 Input schemas accept realistic input and refuse bad input (`<pack>/inputs.test.ts`).
- [ ] AC-7 BrandKit is strict: palette roles primary/background/text required and unique, hex lower-cased, font/logo element kinds, ≤ 10 rules each, tone ≤ 200, version ≥ 1; BrandKitPatch is partial without defaults, null removes logo/voice (`src/shared/brand-kit.test.ts`).
- [ ] AC-8 Design targets: canvases (youtube-thumbnail 1280×720, poster 1080×1620, ad-square 1080×1080, ad-landscape 1200×628, ad-vertical 1080×1920, instagram-post 1080×1350, instagram-story 1080×1920, linkedin-post 1200×628, carousel 1080×1350 ≤ 10 slides, pdf-post 1080×1350 ≤ 20 pages), safe insets, YouTube length-badge keep-out, pdf only for pdf-post; video targets with fps and max length (`src/shared/design-targets.test.ts`).
- [ ] AC-9 `brand:list`, `brand:get`, `brand:delete` validate; VerifyReport and VerifyBudget respect the 3-pass budget (`src/shared/verify.test.ts`).

Workspace
- [ ] AC-10 `writeWorkFiles` writes only inside the work folder: refuses absolute, `..`, backslash, NUL, empty, symlinked folders/files, other extensions; a refused call writes nothing; 200 KB per file, 1 MB per call (ported tests of `agent/write-files`).
- [ ] AC-11 `placeElementFile` copies a library file to `assets/<as>` and returns path and pixel size; refuses names leaving `assets/` and missing sources.

Video
- [ ] AC-12 `video_write` writes into `<session>/work/video/<name>/`, records `composition.json {target}`; a refused path → error with fix, nothing written.
- [ ] AC-13 `video_render_draft` enqueues `video.render` (render lane, waitedOn, label "Rendering draft of <title>", payload with target) → `queued`; no `index.html` → error naming video_write, nothing queued.
- [ ] AC-14 `video_render_final` needs an existing output of kind video and enqueues stage final for it; unknown or wrong-kind output → error.
- [ ] AC-15 `video.render` runner: HyperFrames (`ctx.modulePath`) run on the app's Node with our tool paths, progress lines → `report`, new output (kind video, destination = target) or new version with width/height/note/`source`; readable failure (✗ text, `<project>`), "no video file" when exit 0 without a file, missing module → "<X> is not installed. Open Setup…".
- [ ] AC-16 `buildRenderArgs`, `renderEnv`, `parseProgressLine`, `failureMessage` behave as the old `src/main/render` code.

Image design
- [ ] AC-17 `image_write` resolves all elements first via `ctx.elements` (unknown → error naming it, nothing written), writes files + `design.json` (target, optional custom `size` 200-4096 px), places elements under `assets/`, and reports placed paths with pixel sizes and the canvas.
- [ ] AC-18 `image_export` checks `design.json` (else error naming image_write) and the format against the target (else error listing allowed), then enqueues `image.export` (still lane, waitedOn, "Exporting <title>", default format = target's first, `canvas` = custom size or the target's).
- [ ] AC-19 `image.export` runner: offline Chrome screenshot at the exact canvas (png/jpg), slides in order (`slide-01.png`…), PDF via print plus page previews into an output of kind pdf; missing browser, bad plan, or a page pointing outside the folder → throws.
- [ ] AC-20 `planStill`, `countPages`, `screenshotArgs`, `pdfArgs`, `writePageCopy` behave as the old `src/main/still` code.

Logo
- [ ] AC-21 `logo_create` writes `concepts/NN.svg` and one logo output "<brand> logo concepts" holding all; any unsafe SVG refuses the call (nothing written, no output).
- [ ] AC-22 `logo_refine` writes `logo.svg`, creates the logo output then adds versions (note kept); with a session kit, off-palette colours are reported.
- [ ] AC-23 `logo_export` enqueues `logo.export` with the resolved version (concept sets → error "logo_refine first"); the runner rasterises each size (transparent or colour), adding a version: `logo.svg`, then `logo-<size>.png` ascending.

Brand kit
- [ ] AC-24 Store at `<data>/kits/<id>.json`: create (v1), update (merge, v+1, null removes), get, list (newest first, broken files skipped), remove, cap 50; `kitSummary`, `kitText`.
- [ ] AC-25 `brand_create` saves the kit (sourceSessionId), snapshots `kit.json` as a `brand-kit` output v1, applies it via `ctx.updateState({ brandKitId })` unless `apply: false`.
- [ ] AC-26 `brand_update` → kit and output new versions, unknown id → error "brand_list"; `brand_get` returns the session kit text or "no brand kit"; `brand_list` filters by name; `brand_apply` sets/clears `brandKitId`, unknown id → error.
- [ ] AC-27 `brandHandlers(store)` in `src/main/ipc/harness/handlers/brand.ts` serves `brand:list/get/delete` matching the contract.

Verify
- [ ] AC-28 Overflow: text whose scroll size exceeds its box by > 1 px (`text-overflow`); text/logo outside the canvas (`off-canvas`); images may bleed.
- [ ] AC-29 Safe area: text/logo outside the target insets (message names the side) or inside a keep-out zone (names it); images/shapes ignored.
- [ ] AC-30 Contrast (WCAG: < 3 error, 3-4.5 warning for normal text, large text needs 3) and small text (< 2.5 % of height warns, < 1.5 % errors).
- [ ] AC-31 Brand enforcement (PRD R6): colours not within tolerance of a palette hex or black/white → `off-palette` (one per colour, fix names the nearest role); families other than the kit heading/body (generic fallbacks allowed) → `off-font`; HTML, CSS and SVG.
- [ ] AC-32 Timing: composition root present, duration ≤ target max (`timing-bounds`), canvas equals target (`canvas-size`), every clip inside the timeline (`clip-bounds`, where = `#id`).
- [ ] AC-33 SVG: unsafe content errors (script, handlers, foreignObject, external/`<image>`), missing root/viewBox errors; non-square, > 4 colours, `<text>`, hairline strokes warn.
- [ ] AC-34 Budget: 3 passes per output in `<session>/verify/budget.json`, the 4th refused without counting; reset clears; corrupt file counts as empty.
- [ ] AC-35 Contact sheet path `<session>/verify/<output>/<version>/contact-sheet.png`; even frame times never at the very end; grid HTML with escaped labels, no scripts; ffmpeg keyframe args; Chrome screenshot.
- [ ] AC-36 Outcome: errors first, deduplicated, "Pass N of 3", counts, at most 10 findings with fixes, "N more", ≤ 2000 chars, contact sheet as `preview`; last pass says to show the user; used budget → error with fix.
- [ ] AC-37 Orchestration: `verifyStill/verifyVideo/verifyLogo` find sources from `OutputVersion.source`, take a pass, run the checks (video adds `hyperframes lint`; brand only when the session kit exists in `<data>/kits/`), make the sheet; budget used → error without running anything; unknown output/version or a version without `source` → error costing no pass.
- [ ] AC-38 Measurement: `measureScript` uses computed styles and bounding boxes; `parseMeasuredDom` reads the Layout or throws "layout…"; `measureLayout` runs `--dump-dom` per page and merges with page indexes.
- [ ] AC-39 `parseColor`, `contrastRatio`, `colorDistance`, `colorsIn`, `fontFamiliesIn`.
- [ ] AC-42 Rolling back a `brand-kit` output restores the kit file: `restoreKitFromOutput(dataDir, kitJson)` and `store.restore(kit)` (also recreates a deleted kit); a non-kit file throws (`brand-kit/store.pending.test.ts`).
- [ ] AC-43 `hyperframes lint --json` stays a video check: `lintArgs`, `parseLintOutput` (errors/warnings as code `hyperframes`, `studio_*` dropped, file relative; unreadable output throws) (`verify/checks/hyperframes-lint.pending.test.ts`).

Renderer (`src/renderer/src/components/brand/`)
- [ ] AC-40 View models: card (name, "Version N · updated d MMM yyyy", swatch), detail (palette "Primary · Ember", fonts line, tone/voice or null, do/don't), `editInChatPrompt` names the kit id and brand_update.
- [ ] AC-41 `BrandKitCard` shows name, chips, "Open", "Edit in chat"; `BrandKitDetail` is read-only (no inputs) with "Edit in chat" and "Delete".

## Design

- **Packs:** `src/main/tools/packs/<id>/{index,manifest,inputs,skill,tools,runner}.ts`, tools built with the kernel `defineTool`/`defineRunner`. Tools use only the ToolContext (kernel v2: `dataDir`, `elements`, `modulePath`, `outputs`, `enqueue`). Packs that spawn programs (video, image-design, logo) export `create<Pack>Pack(host)` plus `pack = create<Pack>Pack(unwiredHost)`; brand-kit exports `pack` only. Tool prefix: pack id up to its first hyphen.
- **CreativeHost** (`src/main/verify/host.ts`) is now only `{ run, now }`: the process runner (kills the tree on abort) and a clock, which the context does not give. `verify/modules.ts` turns `ctx.modulePath` into paths or "<X> is not installed. Open Setup…".
- **Work folders:** `<session>/work/{video,image,logo,brand}/<name>/` hold sources (`composition.json` / `design.json` record target and custom size). Runners and tools set `OutputVersion.source` (paths relative to the session folder), so verify finds sources from the handle alone. Verify artefacts live in `<session>/verify/`.
- **Jobs:** tools validate, call `ctx.enqueue` (the harness posts the job block and adds waited jobs to `waitingOn`) and return `queued`; runners do the work, `ctx.outputs.create({ files, meta })` or `addVersion`, and return handles. Runners throw `Error` with an agent-readable message.
- **Brand kits (lead decision):** `<data>/kits/<id>.json`; each create/update adds a `kit.json` version to a `brand-kit` output; rolling that output back restores the kit file (`restoreKitFromOutput`, called by W7 after rollback).
- **Verify budget (lead decision):** `<session>/verify/budget.json`, 3 passes per output; W1 calls `resetVerifyBudgets(sessionDir)` (exported from `src/main/verify/index.ts`) on each user message.
- **Checks:** palette and fonts are errors; `hyperframes lint` kept for video; the rest of the kit is advisory (skill text). Old style packs are dropped (no skill uses them).
- **UI:** read-only viewer (`BrandKitCard`, `BrandKitDetail`, view models), Astryx Card/Heading/Text/Button; "Edit in chat" starts a session with `editInChatPrompt`.
- **IPC:** contract `src/shared/ipc/harness/contract-brand.ts` (`brand:list`, `brand:get`, `brand:delete`); handlers `src/main/ipc/harness/handlers/brand.ts`, composed by W4's `register.ts`.
- **Data / schemas:** `src/shared/brand-kit.ts`, `src/shared/design-targets.ts` (incl. `CustomSize`), `src/shared/verify.ts`.

## Files (contract phase)

- Shared: `src/shared/{brand-kit,design-targets,verify}.ts` (+ tests), `src/shared/ipc/harness/contract-brand.ts`.
- Verify: `src/main/verify/{index,host,modules,stub,workspace,budget,color,styles,measure,contact-sheet,report,run}.ts`, `checks/{overflow,safe-area,legibility,brand,timing,svg,hyperframes-lint}.ts`, `testing/{fake-context,fake-outputs,fake-host,fixtures,run-tool}.ts`, `fixtures/*.html|svg`.
- Packs: `video/{…,render-args}.ts`, `image-design/{…,still-plan,chrome-args,page-copy}.ts`, `logo/…`, `brand-kit/{…,store}.ts`.
- IPC handlers: `src/main/ipc/harness/handlers/brand.ts` (+ pending test).
- Renderer: `src/renderer/src/components/brand/{brand-kit-view.ts,BrandKitCard.tsx,BrandKitDetail.tsx,fixtures.ts,pending.ts}`.

## Old files to delete or refactor in Phase 1

- `src/main/build/**` delete (flow replaced by packs + jobs).
- `src/main/render/**`: bodies of `hyperframes-args.ts`, `progress.ts` → `video/render-args.ts`; `hyperframes.ts` process handling + `kill-tree.ts` → real `host.run` (`src/main/verify/process.ts`); `fixtures/` → `video/fixtures/`; `queue.ts` → W3; rest delete.
- `src/main/still/**`: `plan.ts`, `chrome-args.ts`, `page-copy.ts`, `pdf-prepare.ts` → `image-design/`; `run-browser.ts` → `host.run`; `queue.ts` → W3; rest delete.
- `src/main/guard/**`: `craft-rules/{color,low-contrast,small-text,font-families,input}.ts` and `hyperframes-lint.ts` → `verify/`; rest delete.
- `src/main/brand/**`, `src/main/knowledge/**` and `resources/styles/**` (style packs dropped), `src/main/ipc/handlers/brand.ts(+test)` delete.
- `src/shared/{brand,still,render,checks,style}.ts` and their tests delete (replaced by `brand-kit.ts`, `design-targets.ts`, `verify.ts`).
- `src/main/agent/write-files.ts(+test)` → `verify/workspace.ts`; video/still rules of `system-prompt.ts`/`still-prompt.ts` now live in the skills (W1 deletes the files).
- Renderer: `components/Brand{Page,Card,Editor,Fields,Assets,DeleteDialog,DraftsList,Mark,Preview,Visuals}.tsx`, `ColorField.tsx`, `lib/brand-view.ts(+test)`, `lib/use-brand*.ts` delete.

## Tasks (Phase 1, one commit each, `pnpm check` green)

1. feat(verify): colour, style extraction and static checks (AC-39, 31, 32, 33).
2. feat(verify): layout checks (AC-28, 29, 30).
3. feat(verify): budget, report outcome (AC-34, 36).
4. feat(verify): workspace writer and element placement (AC-10, 11); delete `agent/write-files`.
5. feat(verify): process runner, module lookup, measurement, contact sheet, hyperframes lint (AC-35, 38, 43).
6. feat(brand-kit): store, rollback restore, tools, IPC handlers (AC-24..27, 42); delete `src/main/brand`, `src/shared/brand.ts`.
7. feat(video): render args, tools, runner (AC-12..16); delete `src/main/render`, `src/main/build`.
8. feat(image-design): still plan, args, page copy, tools, runner (AC-17..20); delete `src/main/still`.
9. feat(logo): tools and runner (AC-21..23).
10. feat(verify): orchestration (AC-37); delete `src/main/guard`, `src/main/knowledge`, `src/shared/{checks,style,still,render}.ts`.
11. feat(brand): viewer view models and components (AC-40, 41); delete old brand UI.
12. Rename every passing `*.pending.test.ts(x)` to `*.test.ts(x)`; mark spec done.

## Kernel change requests

All resolved by kernel v2: `OutputStore.create` takes the first files; ToolContext has `dataDir`, `elements`, `modulePath`; `defineTool`/`defineRunner` in `tools/types.ts`; `OutputVersion.source`; `ToolManifest.label`. None open.

## Cross-workstream requests

- **W1:** call `resetVerifyBudgets(sessionDir)` (from `src/main/verify`) when a user message starts a turn (not on `<background-result>` turns); put `kitText(kit)` of `state.brandKitId` in the bearings; drop the video/still rules from the old system prompt (now in skills).
- **W2:** `logo_verify` in `eval/expected-tools.ts` (informed by the lead); registry builds video/image-design/logo with the real `CreativeHost` in Phase 2.
- **W3:** runner kinds/lanes above; runners throw `Error` with a readable message → `job.error`; `JobRunContext.report` drives the step text.
- **W4:** compose `brandHandlers` in `register.ts`; brand viewer route; "Edit in chat" opens a new session with `editInChatPrompt(kit)` and `brandKitId` applied; the first-launch wipe must not touch `<data>/kits/`.
- **W6:** audio uses the kit's `voiceId` by default; studio destination presets should reference `DesignTargetId`/`VideoTargetId` so there is one canvas/safe-area source.
- **W7:** after `rollback` of a `brand-kit` output, call `restoreKitFromOutput(dataDir, <current version kit.json>)`; gallery preview for `brand-kit` outputs (`kit.json` → swatch); pin a logo output to the library as a `logo` element.

## Out of scope

Image or video generation models (ADR 0008), a separate evaluator model pass, kit editing forms (kits change in chat), site brand extraction as its own tool (the agent uses research tools + brand_create), custom sizes on video targets.

## Open questions

1. Does Chrome headless shell write JPEG from `--screenshot=x.jpg`? Verify with a real run in Phase 1; otherwise convert the PNG with ffmpeg.

Resolved by the lead: custom sizes allowed on image targets; `hyperframes lint` kept; rollback restores the kit; style packs dropped.
