import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'
import { runtimeClosure } from './closure-of.mjs'
import { installedRows } from './notices-sources.mjs'

// Packaging cannot be run here, so the unpack list is checked against what is really installed:
// every native or binary file of this machine's production tree, and every package Hyperframes needs.
const patterns = parse(readFileSync('electron-builder.yml', 'utf8')).asarUnpack

/** Minimal glob for the patterns we use: `**` crosses folders, `*` does not. */
function toRegExp(glob) {
  const body = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\//g, '@@DEEP@@')
    .replace(/\*\*/g, '@@ANY@@')
    .replace(/\*/g, '[^/]*')
    .replace(/@@DEEP@@/g, '(?:.*/)?')
    .replace(/@@ANY@@/g, '.*')
  return new RegExp(`^${body}$`)
}
const matchers = patterns.map(toRegExp)
const covered = (path) => matchers.some((m) => m.test(path))

/** Mach-O, ELF or PE by magic bytes: a real program, not a script with a shebang. */
function isBinary(file) {
  const head = readFileSync(file).subarray(0, 4).toString('hex')
  return (
    /^(cffaedfe|cefaedfe|feedface|feedfacf|cafebabe|7f454c46)/.test(head) || head.startsWith('4d5a')
  )
}

const NATIVE = /\.(node|dylib|dll|so)(\.\d+)*$/
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) walk(full, out)
    else out.push({ full, executable: (st.mode & 0o111) !== 0 && isBinary(full) })
  }
  return out
}

describe('asarUnpack plan', () => {
  it('matches the glob helper as intended', () => {
    expect(covered('resources/icon.png')).toBe(true)
    expect(covered('node_modules/a/b/c.node')).toBe(true)
    expect(covered('node_modules/hyperframes/bin/hyperframes.mjs')).toBe(true)
    expect(covered('node_modules/left-pad/index.js')).toBe(false)
    expect(covered('out/main/index.js')).toBe(false)
  })

  it('covers every package that Hyperframes needs at run time', () => {
    const names = runtimeClosure('hyperframes')
    expect(names).toContain('hyperframes')
    expect(names.length).toBeGreaterThan(50)
    const missing = names.filter((n) => !covered(`node_modules/${n}/package.json`))
    expect(missing).toEqual([])
  })

  it('covers every native library and executable in the installed production tree', async () => {
    const rows = await installedRows()
    const files = []
    for (const r of rows) {
      for (const f of walk(r.dir)) {
        const inApp = `node_modules/${r.name}/${relative(r.dir, f.full).split(sep).join('/')}`
        if (NATIVE.test(f.full) || (f.executable && /\/bin\//.test(inApp))) files.push(inApp)
      }
    }
    // Sanity: this machine has at least sharp's addon, libvips and esbuild's binary.
    expect(files.some((f) => f.endsWith('.node'))).toBe(true)
    expect(files.some((f) => f.includes('libvips'))).toBe(true)
    expect(files.some((f) => f.includes('@esbuild/'))).toBe(true)
    expect(files.filter((f) => !covered(f))).toEqual([])
  })
})
