import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from './store'
import type { GenerationStore } from './store'

let root: string
let store: GenerationStore
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-gen-'))
  store = createGenerationStore(root)
})

describe('generation store', () => {
  it('creates a generation with its folder and state files', async () => {
    const g = await store.create({ kind: 'video', destination: 'youtube-short', title: 'Teaser' })
    expect(g.id).toMatch(/^[0-9a-f-]{36}$/)
    for (const f of [
      'generation.json',
      'settings.json',
      'brief.md',
      'decisions.md',
      'feedback.md',
      'chat.ndjson',
    ])
      await expect(readFile(join(root, g.id, f), 'utf8')).resolves.toBeDefined()
    const settings = await store.readSettings(g.id)
    expect(settings).toMatchObject({ kind: 'video', destination: 'youtube-short' })
  })

  it('lists newest first and gets by id', async () => {
    const a = await store.create({ kind: 'video', destination: 'ad', title: 'A' })
    const b = await store.create({ kind: 'image', destination: 'instagram-post', title: 'B' })
    expect((await store.list()).map((g) => g.id)).toEqual([b.id, a.id])
    expect((await store.get(a.id))?.title).toBe('A')
    expect(await store.get('00000000-0000-4000-8000-000000000000')).toBeUndefined()
  })

  it('rejects a destination that does not match the kind', async () => {
    await expect(
      store.create({ kind: 'pdf', destination: 'youtube-video', title: 'x' }),
    ).rejects.toThrow()
  })

  it('appends decisions and feedback and reads them back in order', async () => {
    const g = await store.create({ kind: 'video', destination: 'ad', title: 'A' })
    await store.appendDecision(g.id, 'Use a calm tone')
    await store.appendFeedback(g.id, 'Too fast')
    await store.appendFeedback(g.id, 'No stock music')
    expect(await store.readDecisions(g.id)).toEqual(['Use a calm tone'])
    expect(await store.readFeedback(g.id)).toEqual(['Too fast', 'No stock music'])
  })

  it('folds chat add and patch entries into the current transcript', async () => {
    const g = await store.create({ kind: 'video', destination: 'ad', title: 'A' })
    await store.appendChat(g.id, {
      op: 'add',
      block: { type: 'text', id: 't1', role: 'agent', text: 'Hi' },
    })
    await store.appendChat(g.id, {
      op: 'add',
      block: { type: 'plan', id: 'p1', title: 'Plan', summary: 's', steps: [{ title: 'x' }] },
    })
    await store.appendChat(g.id, { op: 'patch', id: 'p1', patch: { decision: 'approved' } })
    const chat = await store.readChat(g.id)
    expect(chat.map((b) => b.id)).toEqual(['t1', 'p1'])
    expect(chat[1]).toMatchObject({ type: 'plan', decision: 'approved' })
  })

  it('saves settings and the session id', async () => {
    const g = await store.create({ kind: 'video', destination: 'ad', title: 'A' })
    await store.writeSettings(g.id, { ...(await store.readSettings(g.id)), description: 'Launch' })
    await store.saveSessionId(g.id, 'abc')
    expect((await store.readSettings(g.id)).description).toBe('Launch')
    expect((await store.get(g.id))?.sessionId).toBe('abc')
  })
})
