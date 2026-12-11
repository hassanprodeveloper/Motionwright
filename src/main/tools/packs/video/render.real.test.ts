import { execFileSync } from 'node:child_process'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hyperframesEnv, lintArgs, parseLintOutput } from '../../../verify/checks/hyperframes-lint'
import { frameTimes, keyframeArgs, makeContactSheet } from '../../../verify/contact-sheet'
import { processHost } from '../../../verify/process'
import {
  REAL,
  pngSize,
  realChrome,
  realFfmpeg,
  realModulePath,
  realRunContext,
  realToolContext,
  writeAt,
} from '../../../verify/testing/real-tools'
import { workDir } from '../../../verify/workspace'
import { runTool } from '../../../verify/testing/run-tool'
import { createVideoPack } from '.'
import { VideoRenderPayload } from './inputs'
import { createVideoRenderRunner } from './runner'

/** A 1 s composition with a tiny timeline stand-in, so no script is fetched. */
const COMPOSITION = `<!doctype html><html><head><meta charset="UTF-8"><style>html,body{margin:0;width:320px;height:180px;background:#c2410c}h1{color:#fafafa;font:700 40px sans-serif;margin:0}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="1" data-width="320" data-height="180">
<h1 id="title" class="clip" data-start="0" data-duration="1" data-track-index="0">Hi</h1></div>
<script>window.__timelines = window.__timelines || {}; window.__timelines["main"] = (function(){ var t = 0; return { duration: function(){ return 1 }, time: function(v){ if (v !== undefined) t = v; return t }, seek: function(v){ t = v }, pause: function(){}, paused: function(){ return true } } })();</script>
</body></html>`

const signal = new AbortController().signal

/** Manual smoke: MW_REAL_TOOLS=1 MW_REAL_CHROME=... MW_REAL_FFMPEG=... MW_REAL_FFPROBE=... (see real-tools.ts). */
describe.skipIf(!REAL)('video with real HyperFrames, ffmpeg and Chrome', () => {
  it('lints a composition and renders a draft', { timeout: 300_000 }, async () => {
    const t = await realToolContext()
    const root = workDir(t.sessionDir, 'video', 'smoke')
    await writeAt(root, 'index.html', COMPOSITION)
    const script = (await realModulePath('hyperframes'))!
    const lint = await processHost.run(
      { file: process.execPath, args: [script, ...lintArgs(root)], env: hyperframesEnv() },
      { signal },
    )
    const findings = parseLintOutput(lint.stdout, root)
    expect(findings.filter((f) => f.severity === 'error')).toEqual([])

    const payload = {
      sessionId: t.session.id,
      name: 'smoke',
      title: 'Smoke',
      stage: 'draft' as const,
      target: 'square-video' as const,
    }
    const ctx = realRunContext(t, { kind: 'video.render', lane: 'render', payload })
    await createVideoRenderRunner(processHost).run(payload, ctx)
    const video = t.outputs.added[0]!.files[0]!
    const probe = execFileSync(
      process.env['MW_REAL_FFPROBE']!,
      ['-v', 'error', '-show_entries', 'stream=codec_name,duration', '-of', 'csv=p=0', video],
      { encoding: 'utf8' },
    )
    expect(probe).toMatch(/h264/)

    const sheetDir = join(t.sessionDir, 'sheet')
    await mkdir(sheetDir, { recursive: true })
    const cells = []
    for (const [i, s] of frameTimes(1, 4).entries()) {
      const out = join(sheetDir, `f${i}.png`)
      await processHost.run(
        { file: realFfmpeg(), args: keyframeArgs(video, s, out, 320) },
        { signal },
      )
      cells.push({ src: out, label: `${s}s`, width: 320, height: 320 })
    }
    const sheet = await makeContactSheet(processHost, {
      browser: realChrome(),
      cells,
      columns: 4,
      out: join(dirname(sheetDir), 'sheet.png'),
      signal,
    })
    const size = pngSize(await readFile(sheet))
    expect(size.width).toBeGreaterThan(1000)
    expect(size.height).toBeGreaterThan(100)
  })

  it('writes, renders and verifies through the pack tools', { timeout: 300_000 }, async () => {
    const pack = createVideoPack(processHost)
    const t = await realToolContext()
    const written = await runTool(
      pack,
      'video_write',
      {
        name: 'e2e',
        target: 'square-video',
        files: [{ path: 'index.html', content: COMPOSITION }],
      },
      t,
    )
    expect(written.status).toBe('ok')
    const queued = await runTool(pack, 'video_render_draft', { name: 'e2e', title: 'E2E' }, t)
    expect(queued.status).toBe('queued')
    const job = t.enqueued[0]!
    const runner = pack.runners!.find((r) => r.kind === job.kind)!
    const ctx = realRunContext(t, { kind: job.kind, lane: 'render', payload: job.payload })
    await runner.run(VideoRenderPayload.parse(job.payload), ctx)
    const verified = await runTool(pack, 'video_verify', { outputId: t.outputs.all[0]!.id }, t)
    expect(verified.status).toBe('ok')
    const sheet = /[^"]*contact-sheet\.png/.exec(JSON.stringify(verified))?.[0]
    expect((await stat(sheet!)).size).toBeGreaterThan(0)
  })
})
