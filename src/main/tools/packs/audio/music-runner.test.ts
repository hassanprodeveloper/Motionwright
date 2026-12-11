import { randomUUID } from 'node:crypto'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunCtx } from '../studio/fakes'
import { fakeRunnerDeps, libraryElements } from './fakes'
import { MUSIC_STEP, createMusicRunner } from './runners'

const dir = () => mkdtemp(join(tmpdir(), 'mw-music-'))
/** Library with real files in `d`. */
const library = async (d: string) => {
  const els = libraryElements(d)
  for (const e of els) await writeFile(e.file, 'RIFF')
  return els
}

describe('audio.music runner (spec 052)', () => {
  it('AC-19: generated music calls the generator with mood, seconds and seed and saves music.wav', async () => {
    const calls: string[] = []
    const runner = createMusicRunner(fakeRunnerDeps(calls))
    const { ctx, steps, outputs } = fakeRunCtx(await dir(), { kind: 'audio.music' })
    const source = { kind: 'generated', mood: 'dramatic', seed: 7 }
    const result = await runner.run(
      runner.payload.parse({ sessionId: randomUUID(), title: 'Score', seconds: 20, source }),
      ctx,
    )
    expect(calls).toEqual(['music:dramatic:20:7'])
    expect(steps.some((s) => s.step === MUSIC_STEP)).toBe(true)
    expect(outputs.added[0]?.files.map((f) => basename(f))).toEqual(['music.wav'])
    expect(result.handles).toHaveLength(1)
  })

  it('AC-19: a library track is resolved through ctx.elements and copied with its own extension', async () => {
    const d = await dir()
    const runner = createMusicRunner(fakeRunnerDeps())
    const { ctx, outputs } = fakeRunCtx(d, { kind: 'audio.music' }, { elements: await library(d) })
    const resolved: string[] = []
    const resolve = ctx.elements.resolve
    ctx.elements = {
      ...ctx.elements,
      resolve: async (ref) => (resolved.push(ref.id), resolve(ref)),
    }
    const source = { kind: 'library', track: { id: 'song-1', kind: 'music' } }
    await runner.run(
      runner.payload.parse({ sessionId: randomUUID(), title: 'Song', seconds: 42, source }),
      ctx,
    )
    expect(resolved).toEqual(['song-1'])
    expect((await outputs.list())[0]?.kind).toBe('audio')
    expect(outputs.added[0]?.files.map((f) => basename(f))).toEqual(['music.mp3'])
  })
})
