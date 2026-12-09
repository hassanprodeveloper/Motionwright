import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Collection } from '@shared/collection'
import { GenerationSettings } from '@shared/generation'
import { inheritCollection } from './inherit'
import { takeNotice } from './notice'

const gid = '00000000-0000-4000-8000-000000000001'
const collection = (extra: Partial<Collection> = {}): Collection => ({
  id: '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b',
  name: 'Shorts',
  destination: 'youtube-short',
  brandKitId: null,
  designBrief: null,
  createdAt: 'a',
  updatedAt: 'a',
  ...extra,
})

let folder: string
let settings: GenerationSettings
let attached: (string | null)[]
let applied: string[]
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'mw-inherit-'))
  settings = GenerationSettings.parse({ kind: 'video', destination: 'youtube-short' })
  attached = []
  applied = []
})

const run = (c: Collection, options: { kits?: string[]; badBrief?: boolean } = {}) =>
  inheritCollection(
    {
      generations: {
        folder: () => folder,
        readSettings: async () => settings,
        writeSettings: async (_id, s) => {
          settings = s
        },
      },
      brand: {
        kits: async () => (options.kits ?? []).map((id) => ({ id }) as never),
        attach: async (_id, kit) => {
          attached.push(kit)
        },
      },
      briefs: {
        apply: async (_id, md) => {
          if (options.badBrief) throw new Error('Colors: bad value.')
          applied.push(md)
          return []
        },
      },
    },
    gid,
    c,
  )

describe('inheritCollection', () => {
  it('does nothing for a collection with no kit and no brief', async () => {
    expect(await run(collection())).toEqual([])
    expect(attached).toEqual([])
    expect(await takeNotice(folder)).toBeUndefined()
  })

  it('passes on the kit and the brief', async () => {
    const notices = await run(collection({ brandKitId: 'kit', designBrief: '# Brief' }), {
      kits: ['kit'],
    })
    expect(notices).toEqual([])
    expect(settings.brandKitId).toBe('kit')
    expect(attached).toEqual(['kit'])
    expect(applied).toEqual(['# Brief'])
  })

  it('starts without a deleted kit and says so once', async () => {
    const notices = await run(collection({ brandKitId: 'gone' }), { kits: [] })
    expect(notices).toHaveLength(1)
    expect(settings.brandKitId).toBeNull()
    expect(await takeNotice(folder)).toMatch(/brand kit .*no longer exists/i)
    expect(await takeNotice(folder)).toBeUndefined()
  })

  it('starts without a brief that no longer parses and says why', async () => {
    const notices = await run(collection({ designBrief: 'x' }), { badBrief: true })
    expect(notices[0]).toMatch(/design brief/i)
    expect(notices[0]).toMatch(/Colors: bad value/)
  })

  it('puts both problems in one notice', async () => {
    await run(collection({ brandKitId: 'gone', designBrief: 'x' }), { badBrief: true })
    const text = await takeNotice(folder)
    expect(text).toMatch(/brand kit/i)
    expect(text).toMatch(/design brief/i)
    await expect(readFile(join(folder, 'collection-notice.txt'))).rejects.toThrow()
  })
})
