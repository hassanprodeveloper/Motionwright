import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_RECORDING_BYTES } from '@shared/voices'
import { createOwnStore } from './own-store'
import { createOwnVoices, MAX_OWN_BYTES, OwnVoiceError } from './own'

let dir: string
let clip: string
let next: string | undefined
const probe = vi.fn()
const run = vi.fn(async (_bin: string, args: string[]) => {
  await writeFile(args[args.length - 1]!, 'mono-24k')
})

async function setup(ffmpeg: string | null = '/bin/ffmpeg') {
  const store = createOwnStore(join(dir, 'own'))
  const raw = createOwnVoices({
    store,
    probe,
    ffmpeg: async () => ffmpeg ?? undefined,
    run,
    pickFile: async () => next ?? clip,
    now: () => new Date('2026-12-10T10:00:00.000Z'),
  })
  // the app's own picker issues the path first; tests that are not about that go through it
  const own = {
    ...raw,
    add: async (i: Parameters<typeof raw.add>[0]) => {
      next = i.path
      await raw.pick()
      next = undefined
      return raw.add(i)
    },
  }
  return { own, store, raw }
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-own-'))
  clip = join(dir, 'My Clip.m4a')
  await writeFile(clip, 'original')
  probe.mockReset().mockResolvedValue({ seconds: 12, hasAudio: true })
  run.mockClear()
})

const code = async (p: Promise<unknown>): Promise<string> =>
  p.then(
    () => 'ok',
    (e: unknown) => (e instanceof OwnVoiceError ? e.code : 'other'),
  )

describe('own voices: what add accepts (review)', () => {
  it('refuses a path main did not issue from the picker', async () => {
    const { raw } = await setup()
    expect(await code(raw.add({ path: clip, rightsConfirmed: true }))).toBe('path')
    expect(probe).not.toHaveBeenCalled()
  })

  it('refuses a relative or option-like path even after a pick', async () => {
    const { raw } = await setup()
    await raw.pick()
    expect(await code(raw.add({ path: '-i x.wav', rightsConfirmed: true }))).toBe('path')
    expect(await code(raw.add({ path: 'file:/etc/x.wav', rightsConfirmed: true }))).toBe('path')
  })

  it('accepts an issued path again after a refusal, and only once after success', async () => {
    const { raw } = await setup()
    await raw.pick()
    expect(await code(raw.add({ path: clip, rightsConfirmed: false }))).toBe('rights')
    expect(await code(raw.add({ path: clip, rightsConfirmed: true }))).toBe('ok')
    expect(await code(raw.add({ path: clip, rightsConfirmed: true }))).toBe('path')
  })

  it('refuses a file over the size cap before probing', async () => {
    const { raw } = await setup()
    await raw.pick()
    await writeFile(clip, Buffer.alloc(MAX_OWN_BYTES + 1))
    expect(await code(raw.add({ path: clip, rightsConfirmed: true }))).toBe('big')
    expect(probe).not.toHaveBeenCalled()
  })

  it('hands the tools a file: path so it cannot be read as an option or url', async () => {
    const { raw } = await setup()
    await raw.pick()
    await raw.add({ path: clip, rightsConfirmed: true })
    expect(probe).toHaveBeenCalledWith(clip)
    expect(run.mock.calls[0]![1]).toEqual(expect.arrayContaining(['-i', `file:${clip}`]))
  })
})

describe('own voices', () => {
  it('adds a clip as a mono 24 kHz wav copy, stamps the rights time and leaves the original', async () => {
    const { own, store } = await setup()
    const added = await own.add({ path: clip, rightsConfirmed: true })
    expect(added).toMatchObject({ name: 'My Clip', seconds: 12 })
    const [entry] = await store.list()
    expect(entry).toMatchObject({ rightsConfirmedAt: '2026-12-10T10:00:00.000Z' })
    expect(await readFile(store.filePath(entry!.id), 'utf8')).toBe('mono-24k')
    expect(await readFile(clip, 'utf8')).toBe('original')
    const args = run.mock.calls[0]![1]
    expect(args).toEqual(expect.arrayContaining(['-ac', '1', '-ar', '24000', `file:${clip}`]))
  })

  it('uses the given name', async () => {
    const { own } = await setup()
    expect((await own.add({ path: clip, name: ' Ana ', rightsConfirmed: true })).name).toBe('Ana')
  })

  it('needs the rights confirmation', async () => {
    const { own, store } = await setup()
    expect(await code(own.add({ path: clip, rightsConfirmed: false }))).toBe('rights')
    expect(await store.list()).toEqual([])
  })

  it('accepts only wav, mp3 and m4a of 5 to 30 seconds with audio in them', async () => {
    const { own } = await setup()
    expect(await code(own.add({ path: join(dir, 'a.flac'), rightsConfirmed: true }))).toBe('type')
    probe.mockResolvedValue({ seconds: 4.9, hasAudio: true })
    expect(await code(own.add({ path: clip, rightsConfirmed: true }))).toBe('short')
    probe.mockResolvedValue({ seconds: 30.1, hasAudio: true })
    expect(await code(own.add({ path: clip, rightsConfirmed: true }))).toBe('long')
    probe.mockResolvedValue({ seconds: 12, hasAudio: false })
    expect(await code(own.add({ path: clip, rightsConfirmed: true }))).toBe('audio')
    probe.mockResolvedValue({ seconds: 5, hasAudio: true })
    expect(await code(own.add({ path: clip, rightsConfirmed: true }))).toBe('ok')
    probe.mockResolvedValue({ seconds: 30, hasAudio: true })
    expect(await code(own.add({ path: clip, rightsConfirmed: true }))).toBe('ok')
  })

  it('says so when the render tools are missing or the conversion fails', async () => {
    expect(await code((await setup(null)).own.add({ path: clip, rightsConfirmed: true }))).toBe(
      'tools',
    )
    run.mockRejectedValueOnce(new Error('boom'))
    expect(await code((await setup()).own.add({ path: clip, rightsConfirmed: true }))).toBe('audio')
  })

  it('lists, renames and deletes own voices, and refuses an unknown id', async () => {
    const { own, store } = await setup()
    const added = await own.add({ path: clip, rightsConfirmed: true })
    expect((await own.list()).map((u) => u.id)).toEqual([added.id])
    expect((await own.rename(added.id, 'Bo')).name).toBe('Bo')
    const unknown = crypto.randomUUID()
    await expect(own.rename(unknown, 'X')).rejects.toThrow()
    await expect(own.remove(unknown)).rejects.toThrow()
    await own.remove(added.id)
    expect(await own.list()).toEqual([])
    await expect(readFile(store.filePath(added.id))).rejects.toThrow()
  })

  it('picks through the dialog', async () => {
    expect(await (await setup()).own.pick()).toBe(clip)
  })

  describe('recordings', () => {
    const wav = (extra = 0): Uint8Array => {
      const b = new Uint8Array(44 + extra)
      b.set(new TextEncoder().encode('RIFF'), 0)
      b.set(new TextEncoder().encode('WAVE'), 8)
      return b
    }

    it('stores a recording like an added file: rights time, probe limits, converted copy', async () => {
      const { own, store } = await setup()
      const added = await own.addRecording({ data: wav(100), rightsConfirmed: true })
      expect(added).toMatchObject({ name: 'My recording', seconds: 12 })
      const [entry] = await store.list()
      expect(entry).toMatchObject({ rightsConfirmedAt: '2026-12-10T10:00:00.000Z' })
      expect(run.mock.calls[0]![1]).toEqual(expect.arrayContaining(['-ac', '1', '-ar', '24000']))
    })

    it('uses the given name and applies the same length limits', async () => {
      const { own } = await setup()
      expect(
        (await own.addRecording({ data: wav(), name: 'Me', rightsConfirmed: true })).name,
      ).toBe('Me')
      probe.mockResolvedValue({ seconds: 3, hasAudio: true })
      expect(await code(own.addRecording({ data: wav(), rightsConfirmed: true }))).toBe('short')
    })

    it('refuses without the rights, over the size cap, or when it is not a wav', async () => {
      const { own, store } = await setup()
      expect(await code(own.addRecording({ data: wav(), rightsConfirmed: false }))).toBe('rights')
      const big = wav(MAX_RECORDING_BYTES)
      expect(await code(own.addRecording({ data: big, rightsConfirmed: true }))).toBe('long')
      expect(
        await code(own.addRecording({ data: new Uint8Array(60), rightsConfirmed: true })),
      ).toBe('type')
      expect(await store.list()).toEqual([])
      expect(probe).not.toHaveBeenCalled()
    })
  })
})
