import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createLibraryStore } from '../library/store'
import { createFakeSampleSpeaker } from './fake-sample'
import { prepareNarration } from './narration'
import { narrationDeps } from './narration-deps'
import { refreshSkipReason } from './voice-kind'
import type { AudioDeps } from './tools'
import type { AudioWork } from './work'

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), 'mw-narr-own-'))
  const library = createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') })
  const source = join(dir, 'a.wav')
  await writeFile(source, 'x')
  const own = await library.add('voices', { source, name: 'Ana', seconds: 9, kind: 'voice' })
  const rec = await library.add('voices', { source, name: 'Rec', seconds: 9 })
  const asked: { reference: string; name: string }[] = []
  const sample = createFakeSampleSpeaker()
  const speaker = {
    ...sample,
    speakOwn: (r: Parameters<typeof sample.speakOwn>[0]) => {
      asked.push({ reference: r.reference, name: r.name })
      return sample.speakOwn(r)
    },
  }
  const work = { path: (f: string) => join(dir, 'work', f) } as AudioWork
  const deps = {
    id: 'abc',
    library,
    transcriber: async () => undefined,
    sample: speaker,
  } as unknown as AudioDeps
  return { dir, own, rec, asked, deps: narrationDeps(deps, work) }
}

describe('narration in an own voice', () => {
  it('speaks the script from the stored clip of that voice', async () => {
    const { own, asked, deps } = await setup()
    const r = await prepareNarration(
      `own:${own.id}`,
      { script: 'Hello there. Welcome back.' },
      deps,
    )
    expect(r.ok).toBe(true)
    expect(asked).toHaveLength(1)
    expect(asked[0]?.name).toBe('Ana')
    expect(asked[0]?.reference.endsWith(join(own.id, own.file))).toBe(true)
  })

  it('says plainly when the voice was deleted, and when the entry is a recording', async () => {
    const { rec, deps } = await setup()
    const gone = await prepareNarration(`own:${crypto.randomUUID()}`, { script: 'Hi there.' }, deps)
    expect(gone).toMatchObject({ ok: false, error: expect.stringMatching(/no longer.*library/i) })
    const wrong = await prepareNarration(`own:${rec.id}`, { script: 'Hi there.' }, deps)
    expect(wrong.ok).toBe(false)
  })

  it('refreshes like a sample voice: blocked only by the engine', async () => {
    const id = `own:${crypto.randomUUID()}`
    expect(await refreshSkipReason(id, createFakeSampleSpeaker())).toBeUndefined()
    expect(await refreshSkipReason(id, createFakeSampleSpeaker('no engine'))).toBe('no engine')
    expect(await refreshSkipReason(id, undefined)).toMatch(/not available/)
  })
})
