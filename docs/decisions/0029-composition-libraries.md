# 0029. Composition libraries: built once, committed, copied per composition

Status: Accepted · Date: 2026-12-13 · Applies 0005, 0018

## Context

Spec 061 S2: video compositions need three.js, lottie-web, d3 and anime.js, but the remote-ref check (`src/main/security/remote-refs.ts`) rejects every URL except the pinned GSAP script, so a CDN copy is not an option. The HyperFrames 0.10.25 runtime already has adapters for them and finds each through a global: `window.THREE.DefaultLoadingManager` plus `window.__hfThreeTime` and the `hf-seek` event (three), `window.lottie.getRegisteredAnimations()` (lottie), `window.anime.running` (anime.js 3.x; v4 has no such list, so v3.2.2 is pinned), nothing for d3 (draw-only; animate with GSAP or `hf-seek`).

## Decision

- The four packages are **devDependencies** (three 0.187.0 MIT, lottie-web 5.13.0 MIT, d3 7.9.2 ISC, animejs 3.2.2 MIT; licence files read from each package) plus esbuild. They never run in the app.
- `node scripts/build-composition-libs.mjs` writes `resources/composition-libs/<name>.js` (classic script with a header naming package, version and licence) and `LICENSE-<name>`. three is bundled to a minified IIFE (`window.THREE`, 750 KB, because recent three ships no browser build); the others are the packages' own minified browser builds (lottie 306 KB, d3 281 KB, animejs 18 KB). Output is **committed** (all under 1.5 MB), so a build or install needs no extra step and diffs show any bump.
- `resources/**` is already in electron-builder `files` and `asarUnpack`, so the files are on disk in the packaged app. `video_write` `libs: [...]` copies the chosen files to `<work>/libs/<name>.js`; the composition loads `<script src="libs/three.js">`.
- Remote-ref check unchanged: relative `libs/` scripts pass, any CDN URL fails. Files the agent writes into `libs/` are refused (the placed copy is the pinned one). `libs/` is not a version source, so the brand and lint checks see authored files only.

## Consequences

- Bumping a library means `pnpm add -D`, rerunning the script and committing the new files.
- Placed libraries are not in the production dependency tree, so `NOTICE` (generated) does not list them; `docs/THIRD-PARTY.md` has hand-written rows and the licence copies sit beside the scripts.
- Each placed composition folder grows by the chosen scripts (at most about 1.4 MB for all four).
