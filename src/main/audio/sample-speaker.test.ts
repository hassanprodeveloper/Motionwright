import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { VOICE_PACK_BIN, samplePath, voicePackDir } from '../voices/pack'
import type { CloneStatus, CloneVoicePort } from './clone-port'
import { createFakeClone } from './fake-clone'
import { createSampleSpeaker, progressLabel } from './sample-speaker'

let tools = ''
let work = ''
beforeEach(async () => {
  tools = await mkdtemp(join(tmpdir(), 'mw-sample-'))
  work = join(tools, 'work')
})
afterEach(() => rm(tools, { recursive: true, force: true }))

async function installPack(): Promise<void> {
  await mkdir(voicePackDir(tools), { recursive: true })
  await writeFile(join(voicePackDir(tools), VOICE_PACK_BIN), 'x')
  const file = samplePath(tools, 'arlo') ?? ''
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, 'RIFF')
}

const withStatus = (status: CloneStatus): CloneVoicePort => ({
  ...createFakeClone(),
  status: async () => status,
})
const copy = async (_f: string, args: string[]): Promise<void> =>
  copyFile(args[args.indexOf('-i') + 1] ?? '', args.at(-1) ?? '')
const speaker = (port: CloneVoicePort) =>
  createSampleSpeaker({ toolsDir: tools, port, ffmpeg: async () => '/bin/ffmpeg', run: copy })
const LINES = [
  { text: 'Welcome back to the show.' },
  { text: 'Let us begin.', pause: 'long' as const },
]
const ask = (s: ReturnType<typeof speaker>, extra = {}) =>
  s.speak({ sampleId: 'arlo', lines: LINES, workDir: work, seed: 1, ...extra })

describe('what blocks a sample voice', () => {
  it('asks for the voice pack first', async () => {
    const s = speaker(createFakeClone())
    expect(await s.blocker('arlo')).toMatch(/voice pack.*Setup/i)
    const r = await ask(s)
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/voice pack/i) })
  })
  it('then asks for the engine, with its size', async () => {
    await installPack()
    const s = speaker(withStatus({ installed: false }))
    expect(await s.blocker('arlo')).toMatch(/voice engine.*3\.5 GB.*Setup/i)
  })
  it('names the reason when the engine is installed but unhealthy', async () => {
    await installPack()
    const s = speaker(withStatus({ installed: true, healthy: false, reason: 'python missing' }))
    expect(await s.blocker('arlo')).toMatch(/python missing/)
  })
  it('is clear for a sample that is not in the catalogue', async () => {
    expect(await speaker(createFakeClone()).blocker('nobody')).toMatch(/not.*available/i)
  })
  it('is free when both are ready', async () => {
    await installPack()
    expect(await speaker(createFakeClone()).blocker('arlo')).toBeUndefined()
  })
})

describe('speaking', () => {
  it('speaks the lines from the sample file and tells the live label as it goes', async () => {
    await installPack()
    const labels: string[] = []
    const r = await ask(speaker(createFakeClone()), { onProgress: (l: string) => labels.push(l) })
    if (!r.ok) throw new Error(r.error)
    expect(r.spoken.sentences).toHaveLength(2)
    expect(r.spoken.seconds).toBeGreaterThan(0)
    expect((await readFile(r.spoken.file)).length).toBeGreaterThan(44)
    expect(labels[0]).toMatch(/minutes.*older computers/i)
    expect(labels.some((l) => /line 2 of 2.*take 1 of 2/.test(l))).toBe(true)
    expect(labels.every((l) => !/(Arlo|arlo)/.test(l) || /voice/.test(l))).toBe(true)
  })
  it('returns the cancel as a plain result and leaves no files', async () => {
    await installPack()
    const controller = new AbortController()
    const r = await ask(speaker(createFakeClone()), {
      signal: controller.signal,
      onProgress: (l: string) => /take 1 of 2/.test(l) && controller.abort(),
    })
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/cancelled/i) })
    expect(await readFile(join(work, 'narration.wav')).catch(() => 'none')).toBe('none')
  })
})

describe('progressLabel', () => {
  it('describes each phase in plain words', () => {
    const base = { lineId: 'u002', unit: 2, units: 6, done: 3, total: 12 }
    expect(progressLabel('Zephyr', { ...base, phase: 'speaking', take: 1, takes: 2 })).toBe(
      'Speaking line 2 of 6 in the Zephyr voice, take 1 of 2',
    )
    expect(progressLabel('Zephyr', { ...base, phase: 'checking' })).toBe(
      'Choosing the best take of line 2 of 6',
    )
    expect(progressLabel('Zephyr', { ...base, phase: 'assembling' })).toBe(
      'Cleaning up line 2 of 6',
    )
  })
})
