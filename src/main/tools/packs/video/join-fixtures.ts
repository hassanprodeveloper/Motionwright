import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import type { FakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import type { ProcessCall } from '../../../verify/testing/fake-host'
import { createVideoJoinRunner } from './join-runner'
import { segmentRender, segmentRoot } from './segments'

export const probeJson = (seconds: number, codec = 'h264', audio = false) =>
  JSON.stringify({
    streams: [
      {
        codec_type: 'video',
        codec_name: codec,
        width: 1920,
        height: 1080,
        pix_fmt: 'yuv420p',
        r_frame_rate: '30/1',
      },
      ...(audio
        ? [{ codec_type: 'audio', codec_name: 'aac', sample_rate: '48000', channels: 2 }]
        : []),
    ],
    format: { duration: String(seconds) },
  })

/** A session with `n` rendered segments of a youtube-video. */
export async function withSegments(n: number, skip: number[] = []) {
  const t = await fakeToolContext()
  const root = join(t.sessionDir, 'work', 'video', 'long')
  for (let i = 1; i <= n; i += 1) {
    const dir = segmentRoot(root, i)
    await mkdir(join(dir, 'renders'), { recursive: true })
    await writeFile(join(dir, 'index.html'), '<div></div>')
    await writeFile(join(dir, 'composition.json'), JSON.stringify({ target: 'youtube-video' }))
    if (!skip.includes(i)) await writeFile(segmentRender(root, i, 'final'), 'mp4')
  }
  return { t, root }
}

export const payload = (t: FakeToolContext, more: object = {}) => ({
  sessionId: t.session.id,
  name: 'long',
  title: 'Long film',
  segments: 3,
  stage: 'final',
  target: 'youtube-video',
  ...more,
})

/** ffprobe answers per segment; ffmpeg writes its output file. */
export const host = (answers: string[]) => {
  let n = 0
  return fakeHost(async (call: ProcessCall) => {
    if (call.file === '/fake/ffprobe') return { code: 0, stdout: answers[n++] ?? '', stderr: '' }
    await writeFile(call.args.at(-1) ?? '', 'mp4')
    return { code: 0, stdout: '', stderr: '' }
  })
}
export const run = async (t: FakeToolContext, h: ReturnType<typeof host>, p: object = {}) => {
  const runner = createVideoJoinRunner(h)
  const full = payload(t, p)
  const ctx = fakeRunContext(t, { kind: 'video.join', lane: 'render', payload: full })
  return { ctx, result: await runner.run(runner.payload.parse(full), ctx) }
}
