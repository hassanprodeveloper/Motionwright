import { describe, expect, it } from 'vitest'
import type { Generation } from '@shared/generation'
import type { Version } from '@shared/version'
import { createVoiceoverService } from './service'

const gen = (id: string, kind: Generation['kind'], title: string): Generation =>
  ({ id, kind, title, destination: 'youtube-video', createdAt: '' }) as Generation
const version = (stage: 'draft' | 'final'): Version => ({
  id: 'v1',
  number: 1,
  stage,
  createdAt: '',
  draftFile: 'versions/v1/draft.mp4',
})

const setup = (
  voices: Record<string, string | null>,
  versions: Record<string, Version | undefined>,
  sample?: { blocker: (id: string) => Promise<string | undefined> },
) =>
  createVoiceoverService({
    generations: {
      list: async () => [
        gen('a', 'video', 'A'),
        gen('b', 'video', 'B'),
        gen('c', 'video', 'C'),
        gen('d', 'video', 'D'),
        gen('e', 'image', 'E'),
      ],
      readSettings: async (id: string) => ({ voice: voices[id] ?? null }),
    },
    versions: { current: async (id: string) => versions[id] },
    refresh: async () => ({ state: 'failed', error: 'unused' }),
    ...(sample ? { sample } : {}),
  })

describe('voiceover list', () => {
  it('lists only videos, with a reason when one is skipped', async () => {
    const list = await setup(
      { a: 'af_heart', b: null, c: 'rec:5b0f4f02-7f1c-4d0a-9d0e-0a6a1f3d2c11', d: 'af_heart' },
      { a: version('final'), b: version('final'), c: version('final'), d: undefined },
    ).list()
    expect(list.map((i) => i.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(list[0]).toMatchObject({ eligible: true, stage: 'final' })
    expect(list[1]).toMatchObject({ eligible: false, reason: 'No voiceover.' })
    expect(list[2]).toMatchObject({ eligible: false })
    expect(list[2]?.reason).toMatch(/recording/i)
    expect(list[3]).toMatchObject({ eligible: false, reason: 'It has not been rendered yet.' })
  })
})

describe('sample voices (spec 038)', () => {
  const ready = { a: version('draft'), b: version('draft') }
  it('are eligible when the voice pack and engine are there', async () => {
    const list = await setup({ a: 'sample:arlo', b: 'af_heart' }, ready, {
      blocker: async () => undefined,
    }).list()
    expect(list[0]).toMatchObject({ eligible: true, stage: 'draft' })
  })
  it('are skipped with the reason when the pack or the engine is missing', async () => {
    const list = await setup({ a: 'sample:arlo' }, ready, {
      blocker: async (id) => `no engine for ${id}`,
    }).list()
    expect(list[0]).toMatchObject({ eligible: false, reason: 'no engine for arlo' })
  })
})
