import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import { appendDesignNote } from './notes'
import { parseBrief } from './parse'
import { buildBriefFor } from './state'

describe('buildBriefFor', () => {
  it('builds from a generation folder that has no version yet', async () => {
    const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-bs-')))
    const g = await store.create({ kind: 'video', destination: 'youtube-short', title: 'Teaser' })
    await store.writeSettings(g.id, { ...(await store.readSettings(g.id)), style: 'clean-motion' })
    await appendDesignNote(store.folder(g.id), 'pace: slow')
    const r = parseBrief(await buildBriefFor(store, g.id, '9.9.9', new Date('2026-01-02')))
    if (!r.ok) throw new Error(r.errors.join())
    expect(r.brief).toMatchObject({
      name: 'Teaser',
      style: 'clean-motion',
      motion: { pace: 'slow' },
      source: { destination: 'youtube-short', appVersion: '9.9.9', created: '2026-01-02' },
    })
    expect(r.brief.colors).toEqual({})
  })
  it('fails clearly for an unknown generation', async () => {
    const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-bs-')))
    await expect(buildBriefFor(store, crypto.randomUUID(), '1')).rejects.toThrow(/does not exist/)
  })
})
