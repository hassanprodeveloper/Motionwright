import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import type { AudioChoices } from '../library/choices'
import { createToolHost } from './tools'

const A = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const entry = (id: string, name: string) => ({
  id,
  name,
  file: 'a.mp3',
  seconds: 5,
  createdAt: 'x',
  source: 'upload' as const,
})
const choices: AudioChoices = {
  samples: VOICE_SAMPLES.slice(0, 2),
  recordings: [entry(A, 'Mine')],
  ownVoices: [],
  tracks: [],
}

let store: GenerationStore
let id: string
let host: ReturnType<typeof createToolHost>

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-tools-audio-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  host = createToolHost({
    generationId: id,
    store,
    emit: async () => undefined,
    audioChoices: async () => choices,
  })
})

describe('update_settings with sound', () => {
  it('accepts a catalog voice, a recording, generated music, captions and null', async () => {
    for (const patch of [
      { voice: 'sample:arlo' },
      { voice: `rec:${A}` },
      { music: 'generated' },
      { captions: true },
      { voice: null, music: null },
    ])
      expect((await host.call('update_settings', { patch })).ok).toBe(true)
    expect((await store.readSettings(id)).captions).toBe(true)
  })

  it('rejects ids that are not in the libraries or the catalog and says what exists', async () => {
    const voice = await host.call('update_settings', {
      patch: { voice: 'rec:deadbeef-0000-0000-0000-000000000000' },
    })
    expect(voice).toMatchObject({ ok: false, error: expect.stringMatching(/voice.*sample:arlo/is) })
    const gone = await host.call('update_settings', {
      patch: { music: 'track:deadbeef-0000-0000-0000-000000000000' },
    })
    expect(gone).toMatchObject({ ok: false, error: expect.stringMatching(/music.*generated/is) })
    expect((await store.readSettings(id)).voice).toBeNull()
  })

  it('rejects an old preset voice with a clear message', async () => {
    const r = await host.call('update_settings', { patch: { voice: 'af_heart' } })
    expect(r).toMatchObject({
      ok: false,
      error: expect.stringMatching(/preset voice was removed/i),
    })
  })

  it('rejects a malformed id with a tool error, not a crash', async () => {
    expect((await host.call('update_settings', { patch: { voice: 'rec:nope' } })).ok).toBe(false)
  })
})
