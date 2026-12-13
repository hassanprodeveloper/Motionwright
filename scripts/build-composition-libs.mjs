// Builds resources/composition-libs/<name>.js: classic scripts a composition loads with
// <script src="libs/<name>.js"> (spec 061 S2, docs/decisions/0029-composition-libraries.md).
// Usage: node scripts/build-composition-libs.mjs   (the output is committed; rerun after a version bump)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'resources', 'composition-libs')

/**
 * name = file name and CompositionLib id; pkg = npm package; global = what the script defines on window.
 * `file` = a published browser build (UMD, sets the global itself); without it the package is bundled into
 * an IIFE (three ships no browser build any more).
 */
export const LIBS = [
  { name: 'three', pkg: 'three', global: 'THREE' },
  { name: 'lottie', pkg: 'lottie-web', global: 'lottie', file: 'build/player/lottie.min.js' },
  { name: 'd3', pkg: 'd3', global: 'd3', file: 'dist/d3.min.js' },
  { name: 'animejs', pkg: 'animejs', global: 'anime', file: 'lib/anime.min.js' },
]

const pkgDir = (pkg) => join(ROOT, 'node_modules', pkg)

async function source(lib, dir) {
  if (lib.file) return readFileSync(join(dir, lib.file), 'utf8')
  const result = await build({
    stdin: { contents: `export * from '${lib.pkg}'`, resolveDir: dir, loader: 'js' },
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    globalName: lib.global,
    legalComments: 'none',
    target: 'chrome120',
  })
  // A classic script must also set window.<global> (an IIFE `var` is global at script level already).
  return result.outputFiles[0].text
}

mkdirSync(OUT, { recursive: true })
for (const lib of LIBS) {
  const dir = pkgDir(lib.pkg)
  const meta = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const header = `/*! ${lib.pkg} ${meta.version} (${meta.license}) as window.${lib.global}; built by scripts/build-composition-libs.mjs. Licence: LICENSE-${lib.name} */\n`
  writeFileSync(join(OUT, `${lib.name}.js`), header + (await source(lib, dir)))
  const licence = ['LICENSE', 'LICENSE.md'].find((f) => {
    try {
      readFileSync(join(dir, f))
      return true
    } catch {
      return false
    }
  })
  if (!licence) throw new Error(`${lib.pkg} has no licence file`)
  copyFileSync(join(dir, licence), join(OUT, `LICENSE-${lib.name}`))
  console.log(`${lib.name}.js  ${lib.pkg}@${meta.version} ${meta.license}`)
}
