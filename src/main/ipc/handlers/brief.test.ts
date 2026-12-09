import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { sample } from '@shared/design-brief-fixture'
import { ipcContract } from '@shared/ipc/contract'
import { createBriefService } from '../../brief/service'
import { renderBrief } from '../../brief/render'
import { createGenerationStore } from '../../generations/store'
import { emptyChoices } from '../../library/choices'
import { briefHandlers } from './brief'
import { generationHandlers } from './generations'

const setup = async () => {
  const store = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-bh-')), 'g'))
  const briefs = createBriefService({
    store,
    choices: async () => emptyChoices,
    appVersion: '1',
    saveText: async () => false,
  })
  return { store, briefs, brief: briefHandlers(briefs), gen: generationHandlers(store, briefs) }
}

describe('brief handlers', () => {
  it('build, validate and save answer in the contract shape', async () => {
    const { store, brief } = await setup()
    const g = await store.create({ kind: 'image', destination: 'poster', title: 'P' })
    const built = await brief['brief:build']({ id: g.id })
    expect(ipcContract['brief:build'].output.safeParse(built).success).toBe(true)
    const check = await brief['brief:validate']({ markdown: built.markdown })
    expect(check.ok).toBe(true)
    expect(await brief['brief:save']({ id: g.id })).toEqual({ saved: false })
  })
  it('apply returns the notices', async () => {
    const { store, brief } = await setup()
    const g = await store.create({ kind: 'video', destination: 'youtube-video', title: 'V' })
    const r = await brief['brief:apply']({
      id: g.id,
      markdown: renderBrief({ ...sample, style: 'nope' }),
    })
    expect(r.notices.join(' ')).toMatch(/nope/)
  })
})

describe('generations:create with a design brief', () => {
  it('applies the look and keeps the chosen kind and destination', async () => {
    const { store, gen } = await setup()
    const g = await gen['generations:create']({
      kind: 'video',
      destination: 'youtube-video',
      designBrief: renderBrief(sample),
    })
    expect(g.destination).toBe('youtube-video')
    expect(await store.readSettings(g.id)).toMatchObject({
      destination: 'youtube-video',
      style: 'clean-motion',
    })
  })
  it('creates nothing when the brief is invalid and says what failed', async () => {
    const { store, gen } = await setup()
    await expect(
      gen['generations:create']({
        kind: 'video',
        destination: 'youtube-video',
        designBrief: 'not a brief',
      }),
    ).rejects.toThrow(/front matter/)
    expect(await store.list()).toEqual([])
  })
  it('is unchanged without a brief', async () => {
    const { gen } = await setup()
    const g = await gen['generations:create']({ kind: 'image', destination: 'poster' })
    expect(g.title).toBeTruthy()
  })
})
