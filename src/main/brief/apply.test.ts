import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { sample } from '@shared/design-brief-fixture'
import type { DesignBrief } from '@shared/design-brief'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { emptyChoices } from '../library/choices'
import type { AudioChoices } from '../library/choices'
import { applyBrief, planBrief, readAppliedBrief } from './apply'
import { readDesignNotes } from './notes'

let store: GenerationStore
const make = async (destination: 'youtube-video' | 'instagram-reel' | 'poster') =>
  (
    await store.create({
      kind: destination === 'poster' ? 'image' : 'video',
      destination,
      title: 'T',
    })
  ).id
beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-ap-')))
})
const recId = crypto.randomUUID()
const withRecording: AudioChoices = {
  ...emptyChoices,
  recordings: [{ id: recId, name: 'Me', file: 'x.wav' } as AudioChoices['recordings'][number]],
}
const brief = (over: Partial<DesignBrief> = {}): DesignBrief => ({ ...sample, ...over })

describe('planBrief', () => {
  it('keeps a known style, sample voice, generated music and captions', () => {
    const p = planBrief(sample, emptyChoices, 'video')
    expect(p.patch).toEqual({
      style: 'clean-motion',
      voice: 'sample:arlo',
      music: 'generated',
      captions: true,
    })
    expect(p.notices).toEqual([])
  })
  it('drops an unknown style with a notice', () => {
    const p = planBrief(brief({ style: 'no-such-style' }), emptyChoices, 'video')
    expect(p.patch.style).toBeNull()
    expect(p.notices.join(' ')).toMatch(/no-such-style/)
  })
  it('drops a voice recording and a track that are not in this machine libraries', () => {
    const b = brief({
      audio: {
        voice: { id: `rec:${crypto.randomUUID()}`, speed: 1 },
        music: `track:${crypto.randomUUID()}`,
        captions: true,
      },
    })
    const p = planBrief(b, emptyChoices, 'video')
    expect(p.patch).toMatchObject({ voice: null, music: null, captions: false })
    expect(p.notices).toHaveLength(2)
  })
  it('keeps a recording that exists', () => {
    const b = brief({
      audio: { voice: { id: `rec:${recId}`, speed: 1 }, music: null, captions: false },
    })
    expect(planBrief(b, withRecording, 'video').patch.voice).toBe(`rec:${recId}`)
  })
  it('leaves voice and music out for non-video kinds', () => {
    const p = planBrief(sample, emptyChoices, 'image')
    expect(p.patch).toMatchObject({ voice: null, music: null, captions: false })
  })
})

describe('applyBrief', () => {
  it('never changes the locked kind and destination, even if the brief names others', async () => {
    const id = await make('youtube-video')
    await applyBrief(store, id, sample, emptyChoices) // sample says instagram-reel
    const s = await store.readSettings(id)
    expect(s).toMatchObject({ kind: 'video', destination: 'youtube-video', style: 'clean-motion' })
    expect((await store.get(id))?.destination).toBe('youtube-video')
  })
  it('saves the applied brief, notes colours, fonts and pace, and records one decision', async () => {
    const id = await make('youtube-video')
    await applyBrief(store, id, sample, emptyChoices)
    const saved = await readAppliedBrief(store.folder(id))
    expect(saved).toContain('motionwright: 1')
    const notes = await readDesignNotes(store.folder(id))
    expect(notes.join('\n')).toMatch(/#ff5500/)
    expect(notes.join('\n')).toMatch(/Inter/)
    expect(notes).toContain('pace: fast')
    expect(await store.readDecisions(id)).toEqual(['Applied design brief "Spring Reel"'])
  })
  it('has no applied brief until one is applied', async () => {
    const id = await make('poster')
    expect(await readAppliedBrief(store.folder(id))).toBeUndefined()
    expect(await readFile(join(store.folder(id), 'settings.json'), 'utf8')).toContain('poster')
  })
})
