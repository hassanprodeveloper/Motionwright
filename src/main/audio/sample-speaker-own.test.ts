import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { CloneStatus, CloneVoicePort } from './clone-port'
import { createFakeClone } from './fake-clone'
import { createSampleSpeaker } from './sample-speaker'

let dir = ''
let clip = ''
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-own-speak-'))
  clip = join(dir, 'voice.wav')
  await writeFile(clip, 'RIFF')
})
afterEach(() => rm(dir, { recursive: true, force: true }))

const copy = async (_f: string, args: string[]): Promise<void> =>
  copyFile(args[args.indexOf('-i') + 1] ?? '', args.at(-1) ?? '')
const speaker = (port: CloneVoicePort = createFakeClone()) =>
  createSampleSpeaker({ toolsDir: dir, port, ffmpeg: async () => '/bin/ffmpeg', run: copy })
const withStatus = (status: CloneStatus): CloneVoicePort => ({
  ...createFakeClone(),
  status: async () => status,
})
const ask = (s: ReturnType<typeof speaker>, onProgress?: (l: string) => void) =>
  s.speakOwn({
    reference: clip,
    name: 'Ana',
    lines: [{ text: 'Welcome back to the show.' }, { text: 'Let us begin.' }],
    workDir: join(dir, 'work'),
    seed: 1,
    ...(onProgress ? { onProgress } : {}),
  })

describe('speaking in an own voice', () => {
  it('needs only the engine, not the voice pack', async () => {
    expect(await speaker().ownBlocker()).toBeUndefined()
    expect(await speaker(withStatus({ installed: false })).ownBlocker()).toMatch(
      /voice engine.*3\.5 GB.*Setup/i,
    )
    expect(
      await speaker(
        withStatus({ installed: true, healthy: false, reason: 'python missing' }),
      ).ownBlocker(),
    ).toMatch(/python missing/)
  })

  it('speaks from the stored clip and names the voice in the live label', async () => {
    const labels: string[] = []
    const r = await ask(speaker(), (l) => labels.push(l))
    if (!r.ok) throw new Error(r.error)
    expect(r.spoken.sentences).toHaveLength(2)
    expect((await readFile(r.spoken.file)).length).toBeGreaterThan(44)
    expect(labels[0]).toMatch(/Ana.*minutes/i)
    expect(labels.some((l) => /line 2 of 2.*Ana/.test(l))).toBe(true)
  })

  it('says plainly when the engine is missing', async () => {
    const r = await ask(speaker(withStatus({ installed: false })))
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/voice engine/i) })
  })
})
