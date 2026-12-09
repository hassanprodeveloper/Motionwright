import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { AudioLive } from '../audio/live'
import type { AudioTools } from '../audio/tools'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { runRender } from './run'
import { createBuildSession } from './session'

let generations: GenerationStore
let versions: VersionStore
let id: string
let called: string[]
let cleaned: number

let lent: AudioLive | undefined
const audio = (_id?: string, live?: AudioLive): AudioTools => ({
  call: async (name) => {
    lent = live
    called.push(name)
    return { ok: true, message: 'done' }
  },
  cleanup: async () => void (cleaned += 1),
  refresh: async () => ({ ok: false, skipped: true, error: 'unused' }),
})

const deps = (over: { approved?: boolean; withAudio?: boolean } = {}) => ({
  id,
  generations,
  versions,
  queue: createRenderQueue(createFakeRenderer()),
  add: async () => undefined,
  patch: async () => undefined,
  live: () => undefined,
  isPlanApproved: async () => over.approved ?? true,
  onGaveUp: () => undefined,
  ...(over.withAudio === false ? {} : { audio: audio }),
})

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), 'mw-build-audio-'))
  generations = createGenerationStore(join(root, 'g'))
  versions = createVersionStore(generations.folder)
  id = (await generations.create({ kind: 'video', destination: 'youtube-video', title: 'T' })).id
  called = []
  cleaned = 0
})

describe('build session: audio tools', () => {
  it('lend the turn signal and progress to the audio tools', async () => {
    const live: AudioLive = { signal: new AbortController().signal, onProgress: () => undefined }
    await createBuildSession({ ...deps(), audioLive: live }).call('make_voiceover', { script: 'x' })
    expect(lent).toBe(live)
  })

  it('are refused before the plan is approved, like write_files', async () => {
    const s = createBuildSession(deps({ approved: false }))
    for (const name of ['make_voiceover', 'make_music'] as const)
      expect(await s.call(name, { script: 'x', seconds: 10 })).toMatchObject({
        ok: false,
        error: expect.stringMatching(/not approved/i),
      })
    expect(called).toEqual([])
  })

  it('are refused for any kind other than video', async () => {
    const other = await generations.create({
      kind: 'image',
      destination: 'instagram-post',
      title: 'I',
    })
    const s = createBuildSession({ ...deps(), id: other.id })
    expect(await s.call('make_music', { seconds: 10 })).toMatchObject({ ok: false })
    expect(called).toEqual([])
  })

  it('go to the audio tools once approved', async () => {
    const s = createBuildSession(deps())
    expect(await s.call('make_voiceover', { script: 'Hi.' })).toMatchObject({ ok: true })
    expect(await s.call('make_music', { seconds: 10 })).toMatchObject({ ok: true })
    expect(called).toEqual(['make_voiceover', 'make_music'])
  })

  it('say so when audio is not wired', async () => {
    const s = createBuildSession(deps({ withAudio: false }))
    expect(await s.call('make_music', { seconds: 10 })).toMatchObject({
      ok: false,
      error: expect.stringMatching(/not available/i),
    })
  })
})

describe('intermediate audio', () => {
  it('is removed after a successful final render and kept after a draft', async () => {
    const s = createBuildSession(deps())
    await s.call('write_files', { files: [{ path: 'index.html', content: '<p/>' }] })
    await s.call('render', {})
    expect(cleaned).toBe(0)
    const out = await runRender(deps(), id, 'final')
    expect(out.state).toBe('done')
    expect(cleaned).toBe(1)
  })
})

describe('version snapshots', () => {
  it('keep the voice and music display names of the draft', async () => {
    const withNames = {
      ...deps(),
      audioNames: async () => ({ voice: 'Heart', music: 'Generated music' }),
    }
    const s = createBuildSession(withNames)
    await s.call('write_files', { files: [{ path: 'index.html', content: '<p/>' }] })
    await s.call('render', {})
    expect((await versions.detail(id, 'v1')).audioNames).toEqual({
      voice: 'Heart',
      music: 'Generated music',
    })
  })
})
