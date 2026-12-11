import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeHost } from '../../../verify/testing/fake-host'
import { concatList } from './join-args'
import { host, probeJson, run, withSegments } from './join-fixtures'

describe('video.join runner (spec 054 AC-10, AC-11)', () => {
  it('joins by stream copy with a safe relative concat list and saves a video output', async () => {
    const { t, root } = await withSegments(3)
    const h = host([probeJson(60), probeJson(90), probeJson(30)])
    const { ctx, result } = await run(t, h)
    const ffmpeg = h.calls.find((c) => c.file === '/fake/ffmpeg')
    expect(ffmpeg?.args).toEqual(expect.arrayContaining(['-f', 'concat', '-c:v', 'copy']))
    expect(ffmpeg?.args).not.toContain('-safe')
    const list = await readFile(join(root, 'segments', 'join-final.ffconcat'), 'utf8')
    expect(list).toBe(
      concatList(['1/renders/final.mp4', '2/renders/final.mp4', '3/renders/final.mp4']),
    )
    expect(list.startsWith('ffconcat version 1.0\n')).toBe(true)
    expect(ctx.outputs.all[0]).toMatchObject({ kind: 'video', title: 'Long film' })
    expect(ctx.outputs.added[0]?.meta).toMatchObject({ seconds: 180, note: 'joined final' })
    expect(result.handles).toHaveLength(1)
  })

  it('re-encodes when the segments differ in codec or settings', async () => {
    const { t } = await withSegments(2)
    const h = host([probeJson(60), probeJson(60, 'vp9')])
    await run(t, h, { segments: 2 })
    const args = h.calls.find((c) => c.file === '/fake/ffmpeg')?.args ?? []
    expect(args).toEqual(expect.arrayContaining(['-c:v', 'libx264']))
    expect(args).not.toContain('copy')
  })

  it('lays one voiceover track over the whole length', async () => {
    const { t } = await withSegments(2)
    const audio = await t.outputs.create({
      sessionId: t.session.id,
      kind: 'audio',
      title: 'VO',
      files: ['/a/voiceover.wav', '/a/timings.json'],
    })
    const h = host([probeJson(60, 'h264', true), probeJson(60, 'h264', true)])
    await run(t, h, { segments: 2, audio: { outputId: audio.id, versionId: audio.current } })
    const args = h.calls.find((c) => c.file === '/fake/ffmpeg')?.args ?? []
    expect(args).toEqual(expect.arrayContaining(['-map', '1:a:0', '-t', '120', '-c:v', 'copy']))
    expect(args.filter((a) => a === '-i')).toHaveLength(2)
  })

  it('refuses a joined length over the target limit', async () => {
    const { t } = await withSegments(2)
    const h = host([probeJson(1000), probeJson(900)])
    await expect(run(t, h, { segments: 2 })).rejects.toThrow(/1900 s.*at most 1800 s/)
    expect(h.calls.some((c) => c.file === '/fake/ffmpeg')).toBe(false)
  })

  it('fails naming a missing segment, and when ffmpeg fails', async () => {
    const gone = await withSegments(3, [3])
    await expect(run(gone.t, host([]))).rejects.toThrow(/Segment 3 has no final render/)
    const { t } = await withSegments(2)
    const bad = fakeHost((call) =>
      call.file === '/fake/ffprobe'
        ? { code: 0, stdout: probeJson(10), stderr: '' }
        : { code: 1, stdout: '', stderr: 'boom\nInvalid data' },
    )
    await expect(run(t, bad, { segments: 2 })).rejects.toThrow(/could not join.*Invalid data/)
  })

  it('escapes quotes in the concat list', () => {
    expect(concatList(["a'b.mp4"])).toContain("file 'a'\\''b.mp4'")
  })
})
