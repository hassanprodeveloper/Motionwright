import { spawnSync } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const script = join(import.meta.dirname, '../../../../audio/sidecar/chatterbox.py')
const python = spawnSync('python3', ['-c', 'pass']).status === 0 ? 'python3' : undefined
const maybe = python ? describe : describe.skip

/** The sidecar's own guards run before it imports torch, so any Python 3 can test them. */
maybe('chatterbox.py guards', () => {
  const ask = async (req: object) => {
    const done = spawnSync(python ?? 'python3', ['-I', script], {
      input: JSON.stringify(req),
      encoding: 'utf8',
    })
    const events = done.stdout
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as Record<string, unknown>)
    return { status: done.status, events }
  }

  it('says clearly when the reference is missing', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-cbpy-'))
    const r = await ask({
      reference: join(dir, 'no.wav'),
      weightsDir: dir,
      outDir: dir,
      seed: 1,
      takes: 1,
      lines: [],
    })
    expect(r.status).toBe(1)
    expect(r.events).toEqual([
      expect.objectContaining({ event: 'error', code: 'reference_missing' }),
    ])
  })

  it('says clearly when the weights are incomplete', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-cbpy-'))
    await writeFile(join(dir, 'ref.wav'), 'x')
    const r = await ask({
      reference: join(dir, 'ref.wav'),
      weightsDir: dir,
      outDir: dir,
      seed: 1,
      takes: 1,
      lines: [],
    })
    expect(r.status).toBe(1)
    expect(r.events[0]).toMatchObject({ event: 'error', code: 'weights_missing' })
    expect(String(r.events[0]?.['message'])).toContain('ve.safetensors')
  })
})
