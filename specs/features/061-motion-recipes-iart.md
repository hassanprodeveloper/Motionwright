---
id: 061
title: Motion recipe library from the iArt skills (umbrella)
status: in-progress
---

## Goal

The agent can make every kind of video the open-source iArt motion skills cover, inside our own harness: it finds the right recipe (craft guidance adapted to HyperFrames), uses the libraries that recipe needs, and renders, verifies and delivers it like any other video.

## User stories

- As a creator, I ask for "a bar-chart race of these numbers", "a 3D website flyover", "a UI morph", "a text-message story" or "a logo sting" and get a finished video without naming any tool.
- As a creator, I get the same craft quality iArt's skills teach (timing, easing, art direction, delivery specs), applied to my brand kit.
- As the maintainer, every borrowed line is MIT, pinned to a commit and credited.

## Prior art

- `iart-ai/motion-skills` (hub) + 19 pack repos, 56 skills. Audited 2026-12-13: every repo's `LICENSE` is MIT ("Copyright (c) 2026 iart.ai"); no bundled fonts, audio or media. This closes the open note in ADR 0005 (slice 7). Commits pinned: ad-video b4375b4, b-roll bcd5674, data-animation 49b0d47, ecommerce 18bdc66, explainer 9daaea4, freelance fbee875, generative-illustration 0663e9c, javascript-animation 096fc18, kinetic-typography d87bc83, lower-thirds 58d3623, manim 94205f2, map-animation b612231, motion-design 1af5229, talking-head eac1f6b, text-message f19d6d8, tiktok 51e1a78, web-animation 4aeef54, webgl e4430a8, youtube 56115b5.
- Most iArt video skills render with **Remotion** (excluded by ADR 0005). Their guidance is engine-neutral; their code samples are rewritten for HyperFrames. No Remotion code is copied.
- HyperFrames 0.10.25 (Apache-2.0, already ours) ships frame adapters for **gsap, three, lottie, animejs, waapi, css**, so canvas, Three.js, Lottie and SVG work seek-exactly once the libraries can be loaded.
- iArt / Hera blog posts (UI morph, website flyover, product-launch storyboard) are **not** licensed for reuse: ideas only; those recipes are written from scratch.
- Decision: **adapt** (text rewritten into recipes, MIT credit in `NOTICE` + `docs/THIRD-PARTY.md`, licence copy next to the recipes). Same pattern as `studio/skill-youtube.ts`.

## Coverage (56 skills)

| Group | Skills | Plan |
| --- | --- | --- |
| Craft (no engine) | animation-principles, motion-art-direction, color-motion, shot-composition, beat-sync-editing, 60fps-animation, video-delivery-specs, brand-motion-guidelines, creative-brief, remotion-video (patterns only) | Recipes (S1) |
| HyperFrames + GSAP | explainer, repo-launch, launch, promo, testimonial, presentation, wrapped, short-form, countdown, lower-thirds ×2, youtube-intro-outro, kinetic-typography, logo-animation, svg-animation, gsap-web, glassmorphism, whiteboard, diagram, photo-slideshow, product-demo, + UI morph (new) | Recipes (S1, S3) |
| Needs vendored libs | javascript-animation (canvas), motion-background, chart-animation, animated-infographic (d3), threejs-animation, shader-glsl, particle-system, isometric, ascii-animation, lottie-animation, map-animation (GeoJSON/SVG path), + website flyover (new) | Libraries (S2) + recipes (S3) |
| Needs audio/captions | caption-animation, audiogram, text-message-animation | Recipes using our audio pack (S3) |
| Template × data | ad-creative-video, wrapped-video, text-message batch | Batch render (S4) |
| Alpha output | lower-thirds (WebM alpha / ProRes 4444) | Transparent render (S5) |
| Footage input | talking-head-b-roll | B-roll slice (S6) |
| Code-made music | soundtrack | Audio slice (S7) |
| New engine | manim | Separate spec (downloaded runtime like ADR 0015/0017) |
| Excluded | talking-head (fal + ElevenLabs cloud, gen model: ADR 0002/0008), generative-illustration (image gen: ADR 0008), after-effects + Google Earth Studio paths (proprietary apps), page-transition, micro-interaction, accessible-animation (web-app UI, not video), motion-pricing, client-revisions (business) | — |

## Acceptance criteria

- [ ] AC-1: `motion_recipes_find(query)` returns ≤ 5 short cards (id, title, use-when, needs); `motion_recipe_read(id)` returns the recipe text. Recipes live as files with a Zod-checked manifest (id, title, useWhen, libs, source repo + commit, licence).
- [ ] AC-2: every recipe's code follows the existing composition contract (one paused GSAP timeline, clips, safe area, brand kit); a test renders one fixture per recipe family and `video_verify` passes.
- [x] AC-3: `video_write` accepts `libs` (three, lottie-web, d3, animejs): pinned local copies are placed in the work folder; remote-ref check still rejects every other URL; a real render proves each adapter seeks frame-exactly (same frame twice = same pixels).
- [ ] AC-4: the video skill tells the agent to look up a recipe before building; asked for each Coverage row's example, the agent picks the right recipe (eval prompts in tests).
- [ ] AC-5: S4 batch: one composition + a CSV/JSON table → N renders as one output with N versions, queued in the render lane.
- [ ] AC-6: S5: `video_render_final` with `alpha: true` produces a file with a real alpha channel (ffprobe pix_fmt has alpha).
- [ ] AC-7: S6: a user video as input → word-timed transcript (existing Whisper runtime) → overlay graphics → MP4 with the original sound.
- [ ] AC-8: S7: a soundtrack written in Web Audio renders offline to WAV and becomes an audio output usable by `video_write`.
- [ ] AC-9: `NOTICE`, `docs/THIRD-PARTY.md` and ADR 0005 note updated; licence copy next to the recipes; glossary gains "Recipe".

## Design

- **Logic:** new pack `src/main/tools/packs/motion/` (tools `motion_recipes_find`, `motion_recipe_read`, skill text); recipes in `resources/motion-recipes/<id>.md` + `manifest.json`, loaded by a small reader (search = keyword score over title/useWhen/tags, no model). Libs: `resources/composition-libs/<lib>@<ver>/` copied by `video/write.ts`; `security/remote-refs.ts` unchanged (libs are local files).
- **Batch / alpha / b-roll / soundtrack:** new runners in the video and audio packs, wired in `harness/compose/`.
- **IPC:** none for S1–S3 (agent tools only). S4–S7 add tool inputs, not channels, unless the UI needs one (decided in that slice's sub-spec).
- **Data:** recipe manifest schema in `src/shared/motion-recipes.ts`.

## Slices (each a sub-spec, finished before the next)

- S1 Recipe library + craft recipes + 6 core video recipes (explainer, launch, chart, kinetic type, logo, lower third).
- S2 Composition libraries (three, lottie-web, d3, animejs) + canvas-on-timeline pattern.
- S3 Remaining recipes (incl. original UI morph and website flyover).
- S4 Batch render from a data table.
- S5 Transparent render.
- S6 Talking-head B-roll.
- S7 Code-made soundtrack.

## Out of scope

Remotion, Manim (own spec), cloud APIs, image/video generation models, After Effects, syncing upstream automatically (we pin and re-audit by hand).

## Open questions

- Q1 (decided): all of S4–S7, in order.
- Q2 (decided): Manim later, own spec.
- Q3: Does HyperFrames 0.10.25 render alpha directly, or do we render PNG frames and encode with ffmpeg? (checked at the start of S5)

## S2 notes

- Libraries: three 0.187.0 (MIT), lottie-web 5.13.0 (MIT), d3 7.9.2 (ISC), animejs **3.2.2** (MIT; v3 because the HyperFrames adapter reads `window.anime.running`, which v4 lacks). All licences read from the packages; none dropped.
- How HyperFrames 0.10.25 finds each: three -> `window.THREE.DefaultLoadingManager` (+ `window.__hfThreeTime`), lottie -> `window.lottie.getRegisteredAnimations()`, animejs -> `window.anime.running` copied to `window.__hfAnime`; d3 has no adapter. Every adapter also fires a `hf-seek` window event (`detail.time` in seconds), which canvas/WebGL/d3 code uses to draw a frame as a pure function of time. Documented in `libs.ts` and the video skill.
- Choice (ADR 0029): packages are devDependencies; `scripts/build-composition-libs.mjs` writes committed, small scripts to `resources/composition-libs/` (three bundled to an IIFE with esbuild, the others use their own minified browser builds). `video_write libs` copies them to `<work>/libs/<name>.js`. Authored writes into `libs/` are refused; `libs/` is excluded from version sources so verify checks authored files only. Remote-ref check unchanged (tests: relative `libs/` passes, CDN three fails).
- Real proof: `libs.real.test.ts` (MW_REAL_TOOLS=1 MW_REAL_CHROME=...) writes one fixture per library through `video_write`, then `hyperframes snapshot` captures two instants twice in real Chrome: same instant = identical PNG hash, different instants differ. Passed for all four on macOS. It uses snapshots (the renderer's seek path) and needs no ffmpeg; a full MP4 render was not run here (no ffmpeg installed).
- Canvas-on-timeline pattern: draw in an `hf-seek` listener from `e.detail.time`; no `Date.now`, `performance.now` or unseeded `Math.random`.
- Checked: AC-3 [x] (acceptance line in the list above is ticked).
