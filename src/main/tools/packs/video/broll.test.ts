import { writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import type { FakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import type { ProcessCall } from '../../../verify/testing/fake-host'
import { element } from '../studio/fakes'
import { createVideoBrollRunner } from './broll-runner'
import { createVideoTranscribeRunner, NO_SPEECH_MODULE } from './broll-transcribe'
import { videoBrollTool, videoTranscribeTool } from './broll-tool'

const probe = (seconds: number, audio = true) =>
  JSON.stringify({
    streams: [
      { codec_type: 'video', width: 1920, height: 1080 },
      ...(audio ? [{ codec_type: 'audio', codec_name: 'aac' }] : []),
    ],
    format: { duration: String(seconds) },
  })

const host = (answers: string[]) => {
  let n = 0
  return fakeHost(async (call: ProcessCall) => {
    if (call.file === '/fake/ffprobe') return { code: 0, stdout: answers[n++] ?? '', stderr: '' }
    await writeFile(call.args.at(-1) ?? '', 'x')
    return { code: 0, stdout: '', stderr: '' }
  })
}

const setup = async () => {
  const t = await fakeToolContext({
    elements: {
      talk: element({
        id: 'talk',
        kind: 'video',
        name: 'Talk',
        file: '/lib/talk.mp4',
        seconds: 40,
      }),
    },
  })
  const overlay = await t.outputs.create({
    sessionId: t.session.id,
    kind: 'video',
    title: 'Graphics',
    files: ['/g/final.mp4'],
  })
  return { t, overlay: { outputId: overlay.id, versionId: overlay.current } }
}
const source = { id: 'talk', kind: 'video' as const }
const runBroll = async (t: FakeToolContext, h: ReturnType<typeof host>, p: object) => {
  const runner = createVideoBrollRunner(h)
  const full = { sessionId: t.session.id, title: 'Talk with b-roll', source, ...p }
  const ctx = fakeRunContext(t, { kind: 'video.broll', lane: 'render', payload: full })
  return { ctx, result: await runner.run(runner.payload.parse(full), ctx) }
}

describe('video_broll (spec 061 AC-7)', () => {
  it('composites the placements and saves a video output with the original sound', async () => {
    const { t, overlay } = await setup()
    const h = host([probe(40), probe(40, false)])
    const { ctx, result } = await runBroll(t, h, {
      overlay,
      placements: [
        { start: 3, end: 3.5, mode: 'cutaway' },
        { start: 10, end: 14, mode: 'overlay' },
      ],
    })
    const args = h.calls.find((c) => c.file === '/fake/ffmpeg')?.args ?? []
    expect(args[args.indexOf('-i') + 1]).toBe('/lib/talk.mp4')
    expect(args.join(' ')).toContain('between(t,3,4.5)')
    expect(args).toEqual(expect.arrayContaining(['-map', '0:a:0?', '-c:a', 'copy']))
    expect(ctx.outputs.all.at(-1)).toMatchObject({ kind: 'video', title: 'Talk with b-roll' })
    expect(result.handles).toHaveLength(1)
    expect(result.summary).toContain('original sound kept')
  })

  it('fails in plain words when no module or no graphic fits', async () => {
    const { t, overlay } = await setup()
    const runner = createVideoBrollRunner(host([probe(10), probe(10)]))
    const full = {
      sessionId: t.session.id,
      title: 'x',
      source,
      overlay,
      placements: [{ start: 9.9, end: 10, mode: 'cutaway' }],
    }
    const ctx = fakeRunContext(t, { kind: 'video.broll', lane: 'render', payload: full })
    await expect(runner.run(runner.payload.parse(full), ctx)).rejects.toThrow(/No graphic fits/)
  })

  it('the tool queues one render-lane job and refuses a missing video', async () => {
    const { t, overlay } = await setup()
    const input = {
      title: 'T',
      source,
      overlay,
      placements: [{ start: 2, end: 5, mode: 'cutaway' }],
    }
    const ok = await videoBrollTool.run(videoBrollTool.input.parse(input), t)
    expect(ok.status).toBe('queued')
    expect(t.enqueued[0]).toMatchObject({ kind: 'video.broll', lane: 'render', waitedOn: true })
    const bad = await videoBrollTool.run(
      videoBrollTool.input.parse({ ...input, source: { id: 'gone', kind: 'video' } }),
      t,
    )
    expect(bad.status).toBe('error')
  })

  it('rejects a source that is not a video element', () => {
    expect(
      videoBrollTool.input.safeParse({
        title: 'T',
        source: { id: 'a', kind: 'image' },
        overlay: { outputId: randomUUID(), versionId: 'v1' },
        placements: [{ start: 1, end: 3, mode: 'cutaway' }],
      }).success,
    ).toBe(false)
  })
})

describe('video_transcribe', () => {
  const words = [
    { text: 'We', start: 0.2, end: 0.4 },
    { text: 'grew.', start: 0.4, end: 0.9 },
    { text: 'Revenue', start: 2, end: 2.5 },
  ]
  const run = async (
    transcriber: () => Promise<{ transcribe: () => Promise<typeof words> } | undefined>,
  ) => {
    const { t } = await setup()
    const runner = createVideoTranscribeRunner(host([]), transcriber)
    const full = { sessionId: t.session.id, title: 'Talk transcript', source }
    const ctx = fakeRunContext(t, { kind: 'video.transcribe', lane: 'render', payload: full })
    return { t, ctx, run: () => runner.run(runner.payload.parse(full), ctx) }
  }
  it('saves an audio output with word timings and lists the lines', async () => {
    const { ctx, run: go } = await run(async () => ({ transcribe: async () => words }))
    const result = await go()
    expect(ctx.outputs.all.at(-1)).toMatchObject({ kind: 'audio' })
    expect(result.summary).toContain('0.2-0.9 s: We grew.')
    expect(result.summary).toContain('2-2.5 s: Revenue')
  })
  it('says how to fix a missing speech module', async () => {
    const { run: go } = await run(async () => undefined)
    await expect(go()).rejects.toThrow(NO_SPEECH_MODULE)
  })
  it('the tool queues a job', async () => {
    const { t } = await setup()
    const r = await videoTranscribeTool.run(videoTranscribeTool.input.parse({ source }), t)
    expect(r.status).toBe('queued')
    expect(t.enqueued[0]).toMatchObject({ kind: 'video.transcribe' })
  })
})
