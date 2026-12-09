import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { BRIEF_MAX } from '@shared/design-brief'
import { sample } from '@shared/design-brief-fixture'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { emptyChoices } from '../library/choices'
import { readAppliedBrief } from './apply'
import { renderBrief } from './render'
import { createBriefService } from './service'

let store: GenerationStore
let saved: { name: string; text: string }[]
let busy = false
let id: string
const make = () =>
  createBriefService({
    store,
    choices: async () => emptyChoices,
    appVersion: '1.2.3',
    saveText: async (name, text) => {
      saved.push({ name, text })
      return true
    },
    isBusy: () => busy,
  })

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-bsv-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-video', title: 'My Video' })).id
  saved = []
  busy = false
})

describe('brief service', () => {
  it('builds the brief of a generation as DESIGN.md text', async () => {
    const md = await make().build(id)
    expect(md).toContain('motionwright: 1')
    expect(md).toContain('name: My Video')
    expect(md).toContain('App version: 1.2.3')
  })
  it('saves it as a .md file named after the generation', async () => {
    expect(await make().save(id)).toBe(true)
    expect(saved[0]?.name).toBe('My Video design.md')
    expect(saved[0]?.text).toContain('motionwright: 1')
  })
  it('saves the text the user edited instead of the built brief when it is given', async () => {
    expect(await make().save(id, 'my edited text')).toBe(true)
    expect(saved[0]?.text).toBe('my edited text')
  })
  it('validates with a summary, and says which part failed when invalid', () => {
    const svc = make()
    const good = svc.validate(renderBrief(sample))
    expect(good).toMatchObject({ ok: true, errors: [] })
    expect(good.summary).toBe('Spring Reel: 2 colours, 2 fonts, fast pace')
    expect(good.name).toBe('Spring Reel')
    const bad = svc.validate('no front matter')
    expect(bad.ok).toBe(false)
    expect(bad.errors[0]).toMatch(/front matter/)
    expect(svc.validate('x'.repeat(BRIEF_MAX + 1)).errors[0]).toMatch(/12000/)
  })
  it('applies a brief to a generation and returns notices', async () => {
    const notices = await make().apply(id, renderBrief({ ...sample, style: 'nope' }))
    expect(notices.join(' ')).toMatch(/nope/)
    expect(await readAppliedBrief(store.folder(id))).toContain('Spring Reel')
    expect((await store.readSettings(id)).destination).toBe('youtube-video')
  })
  it('refuses an invalid brief and a busy generation without changing anything', async () => {
    await expect(make().apply(id, 'garbage')).rejects.toThrow(/front matter/)
    busy = true
    await expect(make().apply(id, renderBrief(sample))).rejects.toThrow(/running/)
    expect(await readAppliedBrief(store.folder(id))).toBeUndefined()
  })
})
