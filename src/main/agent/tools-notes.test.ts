import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { readDesignNotes } from '../brief/notes'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createToolHost } from './tools'

let store: GenerationStore
let id: string
let host: ReturnType<typeof createToolHost>

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-tn-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  host = createToolHost({ generationId: id, store, emit: async () => undefined })
})

describe('note_design', () => {
  it('appends one line to the generation design notes', async () => {
    const r = await host.call('note_design', { text: 'Pace: fast, cuts every 2 seconds' })
    expect(r.ok).toBe(true)
    expect(await readDesignNotes(store.folder(id))).toEqual(['Pace: fast, cuts every 2 seconds'])
  })
  it('refuses a note over 200 characters and an empty one', async () => {
    expect((await host.call('note_design', { text: 'x'.repeat(201) })).ok).toBe(false)
    expect((await host.call('note_design', { text: '' })).ok).toBe(false)
    expect(await readDesignNotes(store.folder(id))).toEqual([])
  })
})
