import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { Kind, DestinationId } from '@shared/generation'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createFakeStillExporter } from '../still/fake'
import type { FakeStillMode } from '../still/fake'
import { createStillQueue } from '../still/queue'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { createBuildSession, MAX_FIXES } from './session'

let generations: GenerationStore
let versions: VersionStore
let blocks: MessageBlock[]
let patches: Record<string, unknown>[]
let gaveUp: string[]

async function make(kind: Kind, destination: DestinationId, mode: FakeStillMode = 'normal') {
  const id = (await generations.create({ kind, destination, title: 'T' })).id
  const session = createBuildSession({
    id,
    generations,
    versions,
    queue: createRenderQueue(createFakeRenderer()),
    stills: createStillQueue(createFakeStillExporter(mode)),
    add: async (_i, b) => void blocks.push(b),
    patch: async (_i, _b, p) => void patches.push(p),
    live: () => undefined,
    isPlanApproved: async () => true,
    onGaveUp: (s) => void gaveUp.push(s),
  })
  return { id, session }
}
const page = (n: number): string => '<section class="page">x</section>'.repeat(n)

beforeEach(async () => {
  generations = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-bs-')), 'g'))
  versions = createVersionStore(generations.folder)
  blocks = []
  patches = []
  gaveUp = []
})

describe('build session: stills', () => {
  it('exports an image straight to a final version and shows a result block', async () => {
    const { id, session } = await make('image', 'instagram-post')
    await session.call('write_files', { files: [{ path: 'index.html', content: '<p/>' }] })
    const r = await session.call('render', {})
    expect(r).toMatchObject({ ok: true, message: expect.stringMatching(/stop/i) })
    expect(await versions.current(id)).toMatchObject({ stage: 'final', media: 'image' })
    expect(blocks.map((b) => b.type)).toEqual(['progress', 'result'])
    expect(blocks[0]).toMatchObject({ type: 'progress', stage: 'final' })
    expect(blocks[1]).toMatchObject({
      type: 'result',
      stage: 'final',
      media: 'image',
      file: 'versions/v1/output.png',
      width: 1080,
      height: 1350,
      files: ['versions/v1/output.png'],
    })
    expect(await readdir(join(generations.folder(id), '.render'))).toEqual([])
  })

  it('exports a slider in order and a pdf with its page previews', async () => {
    const s = await make('slider', 'instagram-carousel')
    await s.session.call('write_files', {
      files: [
        { path: 'slides/01.html', content: '<p/>' },
        { path: 'slides/02.html', content: '<p/>' },
      ],
    })
    expect((await s.session.call('render', {})).ok).toBe(true)
    expect(blocks.at(-1)).toMatchObject({
      media: 'slider',
      files: ['versions/v1/slide-01.png', 'versions/v1/slide-02.png'],
    })
    const p = await make('pdf', 'linkedin-document')
    await p.session.call('write_files', { files: [{ path: 'index.html', content: page(3) }] })
    expect((await p.session.call('render', {})).ok).toBe(true)
    expect(blocks.at(-1)).toMatchObject({
      media: 'pdf',
      file: 'versions/v1/page-01.png',
      files: ['versions/v1/page-01.png', 'versions/v1/page-02.png', 'versions/v1/page-03.png'],
    })
    expect((await versions.current(p.id))?.outputFile).toBe('versions/v1/output.pdf')
  })

  it('a second render makes the next version', async () => {
    const { id, session } = await make('image', 'poster')
    await session.call('write_files', { files: [{ path: 'index.html', content: '<p/>' }] })
    await session.call('render', {})
    await session.call('render', {})
    expect((await versions.list(id)).map((v) => v.id)).toEqual(['v2', 'v1'])
  })

  it('refuses a missing index.html and a slider with a gap as errors for the agent', async () => {
    const a = await make('image', 'poster')
    expect(await a.session.call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringContaining('index.html'),
    })
    const b = await make('slider', 'instagram-carousel')
    await b.session.call('write_files', { files: [{ path: 'slides/02.html', content: '<p/>' }] })
    expect(await b.session.call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringContaining('01.html'),
    })
  })

  it('hands failures back for two fixes, then shows an error block with Retry', async () => {
    const { id, session } = await make('image', 'poster', 'failing')
    await session.call('write_files', { files: [{ path: 'index.html', content: '<p/>' }] })
    for (let i = 0; i < MAX_FIXES; i++)
      expect(await session.call('render', {})).toMatchObject({
        ok: false,
        error: expect.stringContaining('Fix the composition'),
      })
    expect(patches.at(-1)).toMatchObject({ state: 'retrying' })
    expect(await session.call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringMatching(/stop now/i),
    })
    expect(blocks.at(-1)).toMatchObject({ type: 'error', canRetry: true })
    expect(gaveUp).toEqual(['draft'])
    expect(await versions.current(id)).toBeUndefined()
  })

  it('still needs the plan to be approved', async () => {
    const id = (await generations.create({ kind: 'image', destination: 'poster', title: 'T' })).id
    const session = createBuildSession({
      id,
      generations,
      versions,
      queue: createRenderQueue(createFakeRenderer()),
      stills: createStillQueue(createFakeStillExporter()),
      add: async () => undefined,
      patch: async () => undefined,
      live: () => undefined,
      isPlanApproved: async () => false,
      onGaveUp: () => undefined,
    })
    expect(await session.call('render', {})).toMatchObject({ ok: false })
  })
})
