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

| Group                | Skills                                                                                                                                                                                                                                                                                                      | Plan                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Craft (no engine)    | animation-principles, motion-art-direction, color-motion, shot-composition, beat-sync-editing, 60fps-animation, video-delivery-specs, brand-motion-guidelines, creative-brief, remotion-video (patterns only)                                                                                               | Recipes (S1)                                          |
| HyperFrames + GSAP   | explainer, repo-launch, launch, promo, testimonial, presentation, wrapped, short-form, countdown, lower-thirds ×2, youtube-intro-outro, kinetic-typography, logo-animation, svg-animation, gsap-web, glassmorphism, whiteboard, diagram, photo-slideshow, product-demo, + UI morph (new)                    | Recipes (S1, S3)                                      |
| Needs vendored libs  | javascript-animation (canvas), motion-background, chart-animation, animated-infographic (d3), threejs-animation, shader-glsl, particle-system, isometric, ascii-animation, lottie-animation, map-animation (GeoJSON/SVG path), + website flyover (new)                                                      | Libraries (S2) + recipes (S3)                         |
| Needs audio/captions | caption-animation, audiogram, text-message-animation                                                                                                                                                                                                                                                        | Recipes using our audio pack (S3)                     |
| Template × data      | ad-creative-video, wrapped-video, text-message batch                                                                                                                                                                                                                                                        | Batch render (S4)                                     |
| Alpha output         | lower-thirds (WebM alpha / ProRes 4444)                                                                                                                                                                                                                                                                     | Transparent render (S5)                               |
| Footage input        | talking-head-b-roll                                                                                                                                                                                                                                                                                         | B-roll slice (S6)                                     |
| Code-made music      | soundtrack                                                                                                                                                                                                                                                                                                  | Audio slice (S7)                                      |
| New engine           | manim                                                                                                                                                                                                                                                                                                       | Separate spec (downloaded runtime like ADR 0015/0017) |
| Excluded             | talking-head (fal + ElevenLabs cloud, gen model: ADR 0002/0008), generative-illustration (image gen: ADR 0008), after-effects + Google Earth Studio paths (proprietary apps), page-transition, micro-interaction, accessible-animation (web-app UI, not video), motion-pricing, client-revisions (business) | —                                                     |

## Acceptance criteria

- [x] AC-1: `motion_recipes_find(query)` returns ≤ 5 short cards (id, title, use-when, needs); `motion_recipe_read(id)` returns the recipe text. Recipes live as files with a Zod-checked manifest (id, title, useWhen, libs, source repo + commit, licence).
- [ ] AC-2 (recipes are statically tested for the contract; no render-and-verify fixture yet): every recipe's code follows the existing composition contract (one paused GSAP timeline, clips, safe area, brand kit); a test renders one fixture per recipe family and `video_verify` passes.
- [x] AC-3: `video_write` accepts `libs` (three, lottie-web, d3, animejs): pinned local copies are placed in the work folder; remote-ref check still rejects every other URL; a real render proves each adapter seeks frame-exactly (same frame twice = same pixels).
- [x] AC-4: the video skill tells the agent to look up a recipe before building; asked for each Coverage row's example, the agent picks the right recipe (eval prompts in tests).
- [x] AC-5: S4 batch: one composition + a CSV/JSON table → N renders as one output with N versions, queued in the render lane.
- [ ] AC-6 (implemented with HyperFrames `--format webm|mov`; not confirmed by ffprobe: no ffmpeg on the build machine): S5: `video_render_final` with `alpha: true` produces a file with a real alpha channel (ffprobe pix_fmt has alpha).
- [x] AC-7: S6: a user video as input → word-timed transcript (existing Whisper runtime) → overlay graphics → MP4 with the original sound.
- [x] AC-8 (offline renderer is pure TypeScript from a JSON score, not Web Audio; no agent code runs): S7: a soundtrack written in Web Audio renders offline to WAV and becomes an audio output usable by `video_write`.
- [x] AC-9: `NOTICE`, `docs/THIRD-PARTY.md` and ADR 0005 note updated; licence copy next to the recipes; glossary gains "Recipe".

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

## Status (2026-12-13)

S1–S7 built on `feat/motion-recipes-iart`. Open: AC-2 (render-and-verify fixture per recipe family) and AC-6 (ffprobe check of alpha) need a machine with ffmpeg and Chrome (`MW_REAL_TOOLS=1`). Manim stays a separate spec. Status stays `in-progress` until both are ticked.

## S6 notes

AC-7 status: implemented, covered by fakes (no real-ffmpeg test; no media fixtures in the repo).

- `video_transcribe` (new, `video/broll-transcribe.ts`): ffmpeg extracts mono 16 kHz speech from an uploaded video element or a video/audio output, the existing Whisper `Transcriber` (audio pack port, offline) gives word times, saved as an audio output (`speech.wav` + `timings.json`, same shape as a recording, so it also feeds `video_write` captions). `audio_use_recording` only accepts voice elements, so it was not reused. The transcriber is passed as the 2nd argument of `createVideoPack`; `compose/packs.ts` passes the audio pack's.
- `video_broll` (new, `video/broll-*.ts`): source (video element or output) + overlay (video output) + placements `{start,end,mode,position?}`; ffmpeg overlay filters with `enable='between(t,a,b)'`, original audio mapped through (copy for aac/mp3/alac, else AAC), video re-encoded H.264, saved as a video output or a new version. Cutaway and `position: full` fill the frame; an overlay is a 40% width corner card.
- Timing rules are pure code in `broll-timing.ts` (tests first): lines from word times, graphic 0.2 s before the key word, hold >= 1.5 s, no overlap, gaps < 0.4 s closed, warnings for opening/closing and cutaways over 8 s.
- Recipe `overlay-talking-head-broll` exported as `BROLL_RECIPE` from `motion/recipes/overlay-broll.ts`; NOT yet added to `recipes/index.ts` (lead wires it). VIDEO_SKILL has a "B-roll over footage" section; eval cases in `eval/cases-broll.ts`.
- Skipped: real-alpha overlays (needs S5; until then use cutaways or the corner card), trimming the overlay to the footage length, a real-ffmpeg test.

## S4 notes

AC-5 done: `video_batch` (`src/main/tools/packs/video/batch-*.ts`).

- Mechanism: per row, the template folder is copied to `work/video/<name>/batch/<NNN>/` and a `row.js` (`window.__ROW = {...};`) is written there. The template must load it with `<script src="row.js"></script>`; the tool refuses otherwise and says how to fix it. Values are JSON, with `<`, U+2028 and U+2029 escaped; column names must be simple identifiers.
- Limits: 50 rows per call (CSV text is read up to 200 rows, then the 50 limit applies), template length checked against the target, `stage` draft (default) or final, `labelColumn` or "Row N" names each version.
- Job kind is `video.batch` (the job schema requires `<domain>.<name>`, so not `video-batch`), render lane, resumable: a row is skipped when its folder, `row.js` and render are intact. All versions are saved at the end as ONE output. Failed rows are listed by label in the summary; the job fails only when no row rendered. Progress "Rendering 3 of 12"; abort and pause stop at a row boundary.
- Not done: a real-render test (the existing real tests need MW_REAL_TOOLS and local Chrome/ffmpeg).

## S7 notes

AC-8 (code-made soundtracks): done.

- Tool `audio_soundtrack` (audio pack, async job `audio.soundtrack` on the `audio` lane) takes a Zod JSON score: bpm, bars, beatsPerBar, seed, tracks (kick, snare, hat step patterns; bass, lead, pad notes with wave, ADSR, voices, filter sweep; noise risers; per-track gain, pan, beat-grid echo, fromBar/toBar). Length 5-180 s.
- Decision: the renderer is pure TypeScript DSP in the main process (`soundtrack-render.ts`, `-voices.ts`, `-dsp.ts`), not an OfflineAudioContext in headless Chrome. It needs no browser launch, runs no agent code, is deterministic (seeded noise) and is unit-testable; 44.1 kHz stereo 16-bit WAV via `soundtrack-wav.ts`, master tanh limiter at 0.95.
- Output files: `soundtrack.wav` (main, used by video_write `audio`) and `beats.json` (beats, downbeats, bpm).
- `checkBeatSync(beats, cuts, tolerance = 0.06)` in `soundtrack-beats.ts`: provided and unit tested; not yet called by the video verify step (lead wires it).
- Recipe `audio-code-soundtrack` in `motion/recipes/audio-soundtrack.ts` (`SOUNDTRACK_RECIPE`); `recipes/index.ts` not edited (lead wires it).
- Skipped: the `script` escape hatch (arbitrary Web Audio code) was not built; no real browser render test (not needed).

- Q3 (decided in S5): HyperFrames 0.10.25 renders alpha directly (`--format webm|mov`); no PNG frames or keying needed. See `## S5 notes`.

## S5 notes

**Q3 answer.** `hyperframes render --help` (0.10.25) lists `--format mp4|webm|mov|gif|png-sequence|hls` and states "MOV/WebM render with transparency; png-sequence writes RGBA frames". The dist (`chunk-EVXBLRKV.js`, `api.d.ts`) shows `.webm` is VP9 (`libvpx-vp9`, `yuva420p`, `alpha_mode=1` tag so Chrome decodes the alpha plane) and `.mov` is ProRes 4444 with alpha (`--prores-profile 4444`). So the renderer produces real alpha itself: no chroma-green keying fallback and no PNG-to-ffmpeg step were built.

**How it works.** `video_render_draft|final` take `alpha: boolean` (default false) and `alphaFormat: 'webm' | 'prores'` (default webm). The job payload carries `alpha: <format>`; `buildRenderArgs` appends `--format webm` or `--format mov --prores-profile 4444`; the runner writes `renders/<stage>.webm|.mov` and records note `final (transparent webm)`. File type decides everything downstream (no schema change): `serve-harness` already maps `.webm`/`.mov` mimes; `video_verify` treats a `.webm`/`.mov` version as transparent, adds the `alpha-background` check (error when html, body, `:root` or the root has a background) and builds keyframes composited on a checkerboard (libvpx-vp9 decoder for WebM, which the native VP9 decoder would drop alpha with). VIDEO_SKILL has a "Transparent output" section and the solid-background exception. Eval rows in `cases-alpha.ts`.

**Known limits.** ProRes 4444 `.mov` cannot be played by the app's Chromium, so the gallery shows the file card with Export (`preview-view.ts` maps webm only). The in-app `<video>` shows alpha over the UI background, not a checkerboard (only the verify contact sheet has one). No "solid background" verify rule existed before; the skill text is the only place it was stated.

**AC-6 status.** Code, unit tests and `pnpm check` done; NOT yet confirmed with a real render and `ffprobe` (pix_fmt `yuva420p` for webm, `yuva444p10le` for prores): this environment has no ffmpeg/ffprobe. To confirm, run `MW_REAL_TOOLS=1 MW_REAL_CHROME=... MW_REAL_FFMPEG=... MW_REAL_FFPROBE=... pnpm vitest run render.real` with a transparent composition and `alpha: 'webm'`, then ffprobe `stream=pix_fmt`.

## S2 notes

- Libraries: three 0.187.0 (MIT), lottie-web 5.13.0 (MIT), d3 7.9.2 (ISC), animejs **3.2.2** (MIT; v3 because the HyperFrames adapter reads `window.anime.running`, which v4 lacks). All licences read from the packages; none dropped.
- How HyperFrames 0.10.25 finds each: three -> `window.THREE.DefaultLoadingManager` (+ `window.__hfThreeTime`), lottie -> `window.lottie.getRegisteredAnimations()`, animejs -> `window.anime.running` copied to `window.__hfAnime`; d3 has no adapter. Every adapter also fires a `hf-seek` window event (`detail.time` in seconds), which canvas/WebGL/d3 code uses to draw a frame as a pure function of time. Documented in `libs.ts` and the video skill.
- Choice (ADR 0029): packages are devDependencies; `scripts/build-composition-libs.mjs` writes committed, small scripts to `resources/composition-libs/` (three bundled to an IIFE with esbuild, the others use their own minified browser builds). `video_write libs` copies them to `<work>/libs/<name>.js`. Authored writes into `libs/` are refused; `libs/` is excluded from version sources so verify checks authored files only. Remote-ref check unchanged (tests: relative `libs/` passes, CDN three fails).
- Real proof: `libs.real.test.ts` (MW_REAL_TOOLS=1 MW_REAL_CHROME=...) writes one fixture per library through `video_write`, then `hyperframes snapshot` captures two instants twice in real Chrome: same instant = identical PNG hash, different instants differ. Passed for all four on macOS. It uses snapshots (the renderer's seek path) and needs no ffmpeg; a full MP4 render was not run here (no ffmpeg installed).
- Canvas-on-timeline pattern: draw in an `hf-seek` listener from `e.detail.time`; no `Date.now`, `performance.now` or unseeded `Math.random`.
- Checked: AC-3 [x] (acceptance line in the list above is ticked).
