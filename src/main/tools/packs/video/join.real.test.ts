import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { processHost } from '../../../verify/process'
import {
  REAL,
  realFfmpeg,
  realRunContext,
  realToolContext,
} from '../../../verify/testing/real-tools'
import { createVideoJoinRunner } from './join-runner'
import { segmentRender, segmentRoot } from './segments'

/** Manual smoke: MW_REAL_TOOLS=1 MW_REAL_FFMPEG=... MW_REAL_FFPROBE=... pnpm vitest run join.real */
describe.skipIf(!REAL)('video_join with real ffmpeg', () => {
  it('joins three real segments by stream copy into one video of the summed length', async () => {
    const t = await realToolContext()
    const root = join(t.sessionDir, 'work', 'video', 'long')
    for (const n of [1, 2, 3]) {
      await mkdir(join(segmentRoot(root, n), 'renders'), { recursive: true })
      execFileSync(realFfmpeg(), [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `color=c=blue:s=320x180:r=30:d=${String(n)}`,
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        segmentRender(root, n, 'final'),
      ])
    }
    const payload = {
      sessionId: t.session.id,
      name: 'long',
      title: 'Long',
      segments: 3,
      stage: 'final' as const,
      target: 'square-video' as const,
    }
    const ctx = realRunContext(t, { kind: 'video.join', lane: 'render', payload })
    await createVideoJoinRunner(processHost).run(payload, ctx)
    const out = t.outputs.added[0]?.files[0] ?? ''
    const seconds = execFileSync(
      process.env['MW_REAL_FFPROBE'] ?? '',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out],
      { encoding: 'utf8' },
    )
    expect(Number(seconds)).toBeGreaterThan(5.5)
    expect(Number(seconds)).toBeLessThan(6.6)
  })
})
