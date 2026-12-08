import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { Finding } from '@shared/checks'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeGuard } from '../guard/fake'
import type { DesignGuard } from '../guard/port'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { runRender } from './run'
import { createBuildSession } from './session'

let generations: GenerationStore
let versions: VersionStore
let id: string
let blocks: MessageBlock[]

const error: Finding = {
  code: 'e',
  severity: 'error',
  message: 'Text is too small',
  fixHint: 'Bigger',
}
const warning: Finding = { code: 'w', severity: 'warning', message: 'Two fonts' }
const html = { files: [{ path: 'index.html', content: '<p/>' }] }

const deps = (guards: DesignGuard[] | undefined) => ({
  id,
  generations,
  versions,
  guards,
  queue: createRenderQueue(createFakeRenderer()),
  add: async (_i: string, b: MessageBlock) => void blocks.push(b),
  patch: async () => undefined,
  live: () => undefined,
  isPlanApproved: async () => true,
  onGaveUp: () => undefined,
})
const result = () => blocks.find((b) => b.type === 'result')

beforeEach(async () => {
  generations = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-checks-')), 'g'))
  versions = createVersionStore(generations.folder)
  id = (await generations.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  blocks = []
})

describe('lint then fix', () => {
  it('blocks the first render on errors, with the findings and fix hints and no render', async () => {
    const s = createBuildSession(deps([createFakeGuard([error, warning])]))
    await s.call('write_files', html)
    const r = await s.call('render', {})
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining('Text is too small') })
    expect(r).toMatchObject({ error: expect.stringContaining('Fix: Bigger') })
    expect(blocks).toEqual([])
    expect(await versions.current(id)).toBeUndefined()
  })

  it('renders on the next call even if errors remain, showing them as notes', async () => {
    const s = createBuildSession(deps([createFakeGuard([error, warning])]))
    await s.call('write_files', html)
    await s.call('render', {})
    expect((await s.call('render', {})).ok).toBe(true)
    expect(result()).toMatchObject({
      checks: { errors: 1, warnings: 1, fixed: 0, messages: ['Text is too small', 'Two fonts'] },
    })
  })

  it('counts what the fix pass solved, and saves the checks on the version', async () => {
    const guard = createFakeGuard((_r, call) => (call === 1 ? [error, warning] : [warning]))
    const s = createBuildSession(deps([guard]))
    await s.call('write_files', html)
    await s.call('render', {})
    expect((await s.call('render', {})).ok).toBe(true)
    const expected = { errors: 0, warnings: 1, fixed: 1, messages: ['Two fonts'] }
    expect(result()).toMatchObject({ checks: expected })
    expect((await versions.get(id, 'v1'))?.checks).toEqual(expected)
  })

  it('never blocks on warnings', async () => {
    const s = createBuildSession(deps([createFakeGuard([warning])]))
    await s.call('write_files', html)
    expect((await s.call('render', {})).ok).toBe(true)
    expect(result()).toMatchObject({ checks: { errors: 0, warnings: 1, fixed: 0 } })
  })

  it('reports a clean composition as zero everything', async () => {
    const s = createBuildSession(deps([createFakeGuard([])]))
    await s.call('write_files', html)
    await s.call('render', {})
    expect(result()).toMatchObject({ checks: { errors: 0, warnings: 0, fixed: 0, messages: [] } })
  })

  it('skips a crashing guard with a note and still renders', async () => {
    const broken: DesignGuard = {
      name: 'lint',
      check: async () => {
        throw new Error('boom')
      },
    }
    const s = createBuildSession(deps([broken]))
    await s.call('write_files', html)
    expect((await s.call('render', {})).ok).toBe(true)
    expect(result()).toMatchObject({
      checks: { errors: 0, messages: [expect.stringMatching(/lint.*skipped/)] },
    })
  })

  it('does nothing without guards, so no checks are attached', async () => {
    const s = createBuildSession(deps(undefined))
    await s.call('write_files', html)
    expect((await s.call('render', {})).ok).toBe(true)
    expect(result()).not.toHaveProperty('checks')
  })

  it('shows the draft checks on the final result too', async () => {
    const d = deps([createFakeGuard([warning])])
    const s = createBuildSession(d)
    await s.call('write_files', html)
    await s.call('render', {})
    expect((await runRender(d, id, 'final')).state).toBe('done')
    expect(blocks.filter((b) => b.type === 'result').at(-1)).toMatchObject({
      stage: 'final',
      checks: { warnings: 1 },
    })
  })
})
