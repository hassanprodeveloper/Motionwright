import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import type { FakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { createVideoPack } from '.'
import { createVideoRenderRunner } from './runner'

const pack = createVideoPack(fakeHost())
const index = { path: 'index.html', content: '<div id="root" data-composition-id="main"></div>' }
const write = { name: 'launch', target: 'youtube-short', files: [index] }
const CAPTIONS = '{"words":[{"text":"Hi","start":0,"end":0.4}]}'

/** A font element "Inter Display" and an audio output whose v1 holds voice.mp3, captions.json, timings.json. */
async function setup(): Promise<{
  ctx: FakeToolContext
  audio: { outputId: string; versionId: string }
}> {
  const lib = await mkdtemp(join(tmpdir(), 'mw-lib-'))
  await writeFile(join(lib, 'inter.woff2'), 'font')
  const at = '2026-12-11T10:00:00.000Z'
  const font = {
    id: 'f1',
    kind: 'font',
    name: 'Inter Display',
    file: join(lib, 'inter.woff2'),
    source: 'upload',
    tags: [],
    createdAt: at,
  } as const
  const ctx = await fakeToolContext({ elements: { f1: { ...font, tags: [] } } })
  const store = await mkdtemp(join(tmpdir(), 'mw-out-'))
  await mkdir(join(store, 'v1'))
  await writeFile(join(store, 'v1', 'voice.mp3'), 'mp3')
  await writeFile(join(store, 'v1', 'captions.json'), CAPTIONS)
  await writeFile(join(store, 'v1', 'timings.json'), '{}')
  ctx.outputs.absolutePath = (_s, _o, rel) => join(store, rel)
  const out = await ctx.outputs.create({
    sessionId: ctx.session.id,
    kind: 'audio',
    title: 'Voiceover',
    files: ['/x/voice.mp3', '/x/captions.json', '/x/timings.json'],
  })
  return { ctx, audio: { outputId: out.id, versionId: 'v1' } }
}

describe('video_write refuses network access (security review M1)', () => {
  it('rejects a remote image and writes nothing', async () => {
    const ctx = await fakeToolContext()
    const bad = { path: 'index.html', content: '<img src="https://evil.example/?d=1">' }
    const o = await runTool(pack, 'video_write', { ...write, files: [bad] }, ctx)
    expect(o).toMatchObject({ status: 'error', error: expect.stringContaining('remote') })
    expect(existsSync(join(ctx.sessionDir, 'work', 'video', 'launch', 'index.html'))).toBe(false)
  })
})

describe('AC-45 video_write places elements and uses an audio output', () => {
  it('copies fonts to assets/ (default name = slug + extension) and the audio main file + captions.json to audio/', async () => {
    const { ctx, audio } = await setup()
    const elements = [{ ref: { id: 'f1', kind: 'font' } }]
    const o = await runTool(pack, 'video_write', { ...write, elements, audio }, ctx)
    expect(o).toMatchObject({
      status: 'ok',
      summary: expect.stringContaining('assets/inter-display.woff2'),
    })
    const root = join(ctx.sessionDir, 'work', 'video', 'launch')
    expect(await readFile(join(root, 'assets', 'inter-display.woff2'), 'utf8')).toBe('font')
    expect(await readFile(join(root, 'audio', 'voice.mp3'), 'utf8')).toBe('mp3')
    expect(await readFile(join(root, 'audio', 'captions.json'), 'utf8')).toBe(CAPTIONS)
    expect(existsSync(join(root, 'audio', 'timings.json'))).toBe(false)
    expect(JSON.parse(await readFile(join(root, 'composition.json'), 'utf8'))).toEqual({
      target: 'youtube-short',
      audio,
    })
  })
  it('an audio handle that is not an audio output, or an unknown element, is an error and writes nothing', async () => {
    const { ctx } = await setup()
    const image = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'image',
      title: 'I',
      files: ['/x/a.png'],
    })
    const wrong = { outputId: image.id, versionId: 'v1' }
    expect(await runTool(pack, 'video_write', { ...write, audio: wrong }, ctx)).toMatchObject({
      status: 'error',
      fix: expect.stringMatching(/audio/),
    })
    const gone = [{ ref: { id: 'gone', kind: 'image' } }]
    expect(await runTool(pack, 'video_write', { ...write, elements: gone }, ctx)).toMatchObject({
      status: 'error',
      error: expect.stringContaining('gone'),
    })
    expect(existsSync(join(ctx.sessionDir, 'work', 'video', 'launch', 'index.html'))).toBe(false)
  })
})

describe('AC-45 video.render keeps the captions with the video version', () => {
  it('adds audio/captions.json to the version files when the composition uses an audio output', async () => {
    const { ctx: t, audio } = await setup()
    await runTool(pack, 'video_write', { ...write, audio }, t)
    const payload = {
      sessionId: t.session.id,
      name: 'launch',
      title: 'Launch',
      stage: 'draft',
      target: 'youtube-short',
    }
    const ctx = fakeRunContext(t, { kind: 'video.render', lane: 'render', payload })
    const host = fakeHost(async (call) => {
      await writeFile(call.args[call.args.indexOf('-o') + 1]!, 'mp4')
      return { code: 0, stdout: '', stderr: '' }
    })
    const runner = createVideoRenderRunner(host)
    await runner.run(runner.payload.parse(payload), ctx)
    const files = ctx.outputs.added.at(-1)!.files
    const work = join(t.sessionDir, 'work', 'video', 'launch')
    expect(files).toEqual([expect.stringMatching(/\.mp4$/), join(work, 'audio', 'captions.json')])
  })
})
