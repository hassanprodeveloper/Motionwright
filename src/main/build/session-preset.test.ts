import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { presetOf } from '@shared/presets'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import type { Renderer, RenderRequest } from '../render/port'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { createBuildSession, MAX_FIXES } from './session'

let generations: GenerationStore
let versions: VersionStore
let blocks: MessageBlock[]
let gaveUp: string[]
let requests: Omit<RenderRequest, 'signal'>[]

const root = (w: number, h: number, d: number): string =>
  `<div data-composition-id="main" data-start="0" data-duration="${d}" data-width="${w}" data-height="${h}"></div>`

async function make(destination: 'youtube-short' | 'instagram-reel', html: string) {
  const id = (await generations.create({ kind: 'video', destination, title: 'T' })).id
  const fake = createFakeRenderer()
  const renderer: Renderer = {
    render: (r) => {
      requests.push(r)
      return fake.render(r)
    },
  }
  const session = createBuildSession({
    id,
    generations,
    versions,
    queue: createRenderQueue(renderer),
    add: async (_i, b) => void blocks.push(b),
    patch: async () => undefined,
    live: () => undefined,
    isPlanApproved: async () => true,
    onGaveUp: (s) => void gaveUp.push(s),
  })
  await session.call('write_files', { files: [{ path: 'index.html', content: html }] })
  return { id, session }
}

beforeEach(async () => {
  generations = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-bp-')), 'g'))
  versions = createVersionStore(generations.folder)
  blocks = []
  gaveUp = []
  requests = []
})

describe('build gate from the preset snapshot', () => {
  it('renders a composition of the right size and gives the renderer the preset fps', async () => {
    const { session } = await make('youtube-short', root(1080, 1920, 30))
    expect(await session.call('render', {})).toMatchObject({ ok: true })
    expect(requests[0]?.fps).toBe(30)
  })

  it('refuses a composition of another size without starting the renderer', async () => {
    const { session } = await make('youtube-short', root(1920, 1080, 30))
    const r = await session.call('render', {})
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/1080x1920/) })
    expect(requests).toHaveLength(0)
  })

  it('refuses a composition longer than the app limit', async () => {
    const { session } = await make('instagram-reel', root(1080, 1920, 120))
    expect(await session.call('render', {})).toMatchObject({
      ok: false,
      error: expect.stringMatching(/app limit of 90/),
    })
    expect(requests).toHaveLength(0)
  })

  it('counts a refusal as a fix attempt and gives up like a failed render', async () => {
    const { session } = await make('youtube-short', root(1920, 1080, 30))
    for (let i = 0; i < MAX_FIXES; i++) await session.call('render', {})
    const last = await session.call('render', {})
    expect(last).toMatchObject({ ok: false, error: expect.stringMatching(/do not call render/i) })
    expect(gaveUp).toEqual(['draft'])
    expect(blocks.at(-1)).toMatchObject({ type: 'error', canRetry: true })
  })

  it('uses the snapshot, not the current code', async () => {
    const { id, session } = await make('youtube-short', root(1080, 1920, 30))
    const old = { ...presetOf('youtube-short'), canvas: { width: 720, height: 1280 } }
    await writeFile(join(generations.folder(id), 'preset.json'), JSON.stringify(old))
    expect(await session.call('render', {})).toMatchObject({ ok: false })
    await session.call('write_files', {
      files: [{ path: 'index.html', content: root(720, 1280, 30) }],
    })
    expect(await session.call('render', {})).toMatchObject({ ok: true })
  })
})
