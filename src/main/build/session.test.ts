import { existsSync } from 'node:fs'
import { mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import type { FakeRenderStep } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { createBuildSession, MAX_FIXES } from './session'

let generations: GenerationStore
let versions: VersionStore
let id: string
let blocks: MessageBlock[]
let patches: { blockId: string; patch: Record<string, unknown> }[]
let gaveUp: string[]
let approved: boolean

const session = (script: FakeRenderStep[][]) => {
  let n = 0
  const queue = createRenderQueue(
    createFakeRenderer(() => script[Math.min(n++, script.length - 1)] ?? []),
  )
  return createBuildSession({
    id,
    generations,
    versions,
    queue,
    add: async (_i, b) => void blocks.push(b),
    patch: async (_i, blockId, patch) => void patches.push({ blockId, patch }),
    live: () => undefined,
    isPlanApproved: async () => approved,
    onGaveUp: (s) => void gaveUp.push(s),
  })
}
const html = [{ path: 'index.html', content: '<p/>' }]

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), 'mw-build-'))
  generations = createGenerationStore(join(root, 'g'))
  versions = createVersionStore(generations.folder)
  id = (await generations.create({ kind: 'video', destination: 'youtube-video', title: 'T' })).id
  blocks = []
  patches = []
  gaveUp = []
  approved = true
})

describe('build session: gates', () => {
  it('refuses write_files and render before the plan is approved', async () => {
    approved = false
    const s = session([[]])
    for (const [name, input] of [
      ['write_files', { files: html }],
      ['render', {}],
    ] as const)
      expect(await s.call(name, input)).toMatchObject({
        ok: false,
        error: expect.stringMatching(/not approved/i),
      })
    expect(existsSync(versions.compositionDir(id))).toBe(false)
  })

  it('refuses every other kind', async () => {
    const other = await generations.create({
      kind: 'image',
      destination: 'instagram-post',
      title: 'I',
    })
    const s = createBuildSession({
      id: other.id,
      generations,
      versions,
      queue: createRenderQueue(createFakeRenderer()),
      add: async () => undefined,
      patch: async () => undefined,
      live: () => undefined,
      isPlanApproved: async () => true,
      onGaveUp: () => undefined,
    })
    expect(await s.call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringMatching(/only videos/i),
    })
    expect(await s.call('write_files', { files: html })).toMatchObject({ ok: false })
  })

  it('rejects bad write_files input and escapes', async () => {
    const s = session([[]])
    expect((await s.call('write_files', { files: [] })).ok).toBe(false)
    expect((await s.call('write_files', { files: [{ path: '../x.html', content: '' }] })).ok).toBe(
      false,
    )
  })
})

describe('build session: render', () => {
  it('needs a composition first', async () => {
    expect(await session([[]]).call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringMatching(/index\.html/),
    })
    expect(await versions.current(id)).toBeUndefined()
  })

  it('renders a draft, saves v1, shows a result and tells the agent to stop', async () => {
    const s = session([[{ progress: 0.5 }]])
    await s.call('write_files', { files: html })
    const r = await s.call('render', {})
    expect(r).toMatchObject({ ok: true, message: expect.stringMatching(/stop/i) })
    expect((await versions.current(id))?.stage).toBe('draft')
    expect(blocks.map((b) => b.type)).toEqual(['progress', 'result'])
    expect(blocks[1]).toMatchObject({
      stage: 'draft',
      file: 'versions/v1/draft.mp4',
      width: 1920,
      height: 1080,
    })
    expect(patches.at(-1)?.patch).toMatchObject({ state: 'done' })
    expect(await readdir(join(generations.folder(id), '.render'))).toEqual([]) // intermediates removed (ADR 0009)
  })

  it('hands a failure back to the agent and shows fixing and retrying', async () => {
    const s = session([[{ fail: 'ReferenceError: nope' }], []])
    await s.call('write_files', { files: html })
    const first = await s.call('render', {})
    expect(first).toMatchObject({
      ok: false,
      error: expect.stringContaining('ReferenceError: nope'),
    })
    expect(patches.at(-1)?.patch).toMatchObject({
      state: 'retrying',
      label: 'Fixing and retrying (1 of 2)',
    })
    expect(await versions.current(id)).toBeUndefined() // a failed render never creates a version
    expect((await s.call('render', {})).ok).toBe(true)
    expect(blocks.some((b) => b.type === 'error')).toBe(false)
  })

  it('gives up after the capped retries with an error block and Retry', async () => {
    const s = session([[{ fail: 'bad' }]])
    await s.call('write_files', { files: html })
    for (let i = 0; i < MAX_FIXES; i++) expect((await s.call('render', {})).ok).toBe(false)
    expect(gaveUp).toEqual([])
    const last = await s.call('render', {})
    expect(last).toMatchObject({ ok: false, error: expect.stringMatching(/stop now/i) })
    expect(gaveUp).toEqual(['draft'])
    expect(blocks.at(-1)).toMatchObject({ type: 'error', canRetry: true })
    expect(patches.at(-1)?.patch).toMatchObject({ state: 'failed' })
    expect(await versions.current(id)).toBeUndefined()
  })

  it('refuses to change a finished video', async () => {
    const s = session([[]])
    await s.call('write_files', { files: html })
    await s.call('render', {})
    await writeFile(join(generations.folder(id), 'x'), '')
    const tmp = join(versions.tempDir(id, 'f'), 'o.mp4')
    await (await import('node:fs/promises')).mkdir(versions.tempDir(id, 'f'), { recursive: true })
    await writeFile(tmp, 'F')
    await versions.saveFinal({ generationId: id, rendered: tmp })
    expect(await s.call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringMatching(/final/i),
    })
  })
})
