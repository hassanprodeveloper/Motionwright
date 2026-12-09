import { mkdtemp, mkdir, writeFile, utimes } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildVoicePack } from './build-voice-pack.mjs'

async function fixture(order, mtime) {
  const dir = await mkdtemp(join(tmpdir(), 'mw-vp-'))
  const src = join(dir, 'voices')
  await mkdir(src)
  for (const name of order) {
    const file = join(src, name)
    await writeFile(file, `data of ${name}`)
    await utimes(file, mtime, mtime)
  }
  await writeFile(join(src, 'notes.txt'), 'ignored')
  return { dir, src }
}

describe('buildVoicePack', () => {
  it('is reproducible: same files give the same sha256 whatever the order or timestamps', async () => {
    const a = await fixture(['b.wav', 'a.wav', 'details.md'], new Date('2021-03-04T05:06:07Z'))
    const b = await fixture(['details.md', 'a.wav', 'b.wav'], new Date('2024-09-09T09:09:09Z'))
    const one = await buildVoicePack({ srcDir: a.src, outFile: join(a.dir, 'out', 'p.zip') })
    const two = await buildVoicePack({ srcDir: b.src, outFile: join(b.dir, 'out', 'p.zip') })
    expect(one.sha256).toMatch(/^[a-f0-9]{64}$/)
    expect(two.sha256).toBe(one.sha256)
    expect(two.size).toBe(one.size)
  })

  it('packs only .wav files and details.md', async () => {
    const a = await fixture(['a.wav', 'details.md'], new Date())
    const out = join(a.dir, 'p.zip')
    const { entries } = await buildVoicePack({ srcDir: a.src, outFile: out })
    expect(entries).toEqual(['a.wav', 'details.md'])
  })
})
