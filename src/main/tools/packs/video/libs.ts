import { existsSync } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { CompositionLib } from '@shared/motion-recipes'

/**
 * Composition libraries (spec 061 S2, ADR 0029): pinned classic scripts built by
 * `scripts/build-composition-libs.mjs` into `resources/composition-libs/<name>.js` and copied to
 * `<work>/libs/<name>.js` by video_write, so a composition loads `<script src="libs/three.js"></script>`.
 *
 * How the HyperFrames 0.10.25 runtime (hyperframe.runtime.iife.js) finds each one, which fixes the global:
 * - three  -> `window.THREE.DefaultLoadingManager` (waits for itemsLoaded); `window.__hfThreeTime` holds the
 *             seek time in seconds, so the composition renders `scene` as a pure function of it.
 * - lottie -> `window.lottie.getRegisteredAnimations()`; each is paused and seeked by the adapter.
 * - animejs-> `window.anime.running` (anime.js 3.x only; v4 has no such list); instances are collected into
 *             `window.__hfAnime`, then paused and seeked in ms. Create them with the default autoplay.
 * - d3     -> no adapter: d3 only draws; animate its elements with GSAP (the paused timeline) or CSS.
 */
export const LIB_GLOBALS: Record<CompositionLib, string> = {
  three: 'THREE',
  lottie: 'lottie',
  d3: 'd3',
  animejs: 'anime',
}

/** The folder holding the built libraries: found by walking up from this file (src in tests, out/main when built). */
export function findLibsDir(from: string = import.meta.dirname): string {
  for (let dir = from; ; dir = dirname(dir)) {
    const candidate = join(dir, 'resources', 'composition-libs')
    if (existsSync(candidate)) return candidate
    if (dirname(dir) === dir) throw new Error('The composition libraries are missing from the app.')
  }
}

/** Copies the chosen libraries to `<root>/libs/<name>.js`; returns the relative paths. Names must be valid ids. */
export async function placeLibs(
  root: string,
  libs: readonly CompositionLib[],
  libsDir: string = findLibsDir(),
): Promise<string[]> {
  const names = [...new Set(libs)]
  if (!names.length) return []
  await mkdir(join(root, 'libs'), { recursive: true })
  for (const name of names)
    await copyFile(join(libsDir, `${name}.js`), join(root, 'libs', `${name}.js`))
  return names.map((n) => `libs/${n}.js`)
}
