import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { VideoTarget } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { VerifyFinding } from '@shared/verify'
import { checkAlphaBackground } from './checks/alpha-background'
import { checkBrand } from './checks/brand'
import { hyperframesEnv, lintArgs, parseLintOutput } from './checks/hyperframes-lint'
import { checkSvg } from './checks/svg'
import { checkTiming } from './checks/timing'
import { LOGO_PREVIEW_SIZES, frameTimes, keyframeArgs, makeContactSheet } from './contact-sheet'
import type { CreativeHost } from './host'
import { postFrames } from '../tools/chat-frames'
import { hyperframesTools, requireModule } from './modules'
import { brandSources, prepare, runPass, versionFiles } from './run-common'
import type { VerifyRequest } from './run-common'
import { sessionKit } from './session-kit'

const FRAME_WIDTH = 320
const clock = (s: number): string => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
const missing = (error: string): ToolOutcome => ({
  status: 'error',
  error,
  fix: 'Ask the user to install it in Setup, then verify again.',
})

/** `hyperframes lint` findings; output the app cannot read becomes one warning instead of failing verify. */
async function lint(
  host: CreativeHost,
  script: string,
  dir: string,
  signal: AbortSignal,
): Promise<VerifyFinding[]> {
  const r = await host.run(
    { file: process.execPath, args: [script, ...lintArgs(dir)], env: hyperframesEnv() },
    { signal },
  )
  try {
    return parseLintOutput(r.stdout, dir)
  } catch (e) {
    return [
      {
        code: 'hyperframes',
        severity: 'warning',
        message: e instanceof Error ? e.message : 'Lint failed.',
      },
    ]
  }
}

/** Video (video_verify): lint + timing + canvas on the composition, brand on its sources, keyframe sheet. */
export async function verifyVideo(
  req: VerifyRequest & { frames: number },
  target: VideoTarget,
  host: CreativeHost,
): Promise<ToolOutcome> {
  const prepared = await prepare(req)
  if (!prepared.ok) return prepared.outcome
  const { p } = prepared
  const tools = await hyperframesTools(req.ctx.modulePath)
  if (!tools.ok) return missing(tools.error)
  const { ctx } = req
  return runPass(req, p, async (sheet) => {
    const index = p.sources.find((s) => s.endsWith('index.html')) ?? p.sources[0]!
    const dir = dirname(index)
    const html = await readFile(index, 'utf8').catch(() => '')
    const kit = await sessionKit(ctx)
    const findings = [
      ...checkTiming(html, target),
      ...(await lint(host, tools.tools.script, dir, ctx.signal)),
      ...(kit ? checkBrand(await brandSources(p.sources, dir), kit) : []),
    ]
    const video = versionFiles(ctx, p, /\.(mp4|mov|webm)$/i)[0]
    // A .webm/.mov version is a transparent render (S5): the opaque-background expectation does not apply.
    const alpha = video !== undefined && /\.(mov|webm)$/i.test(video)
    if (alpha) findings.push(...checkAlphaBackground(html))
    if (!video) return { findings }
    const seconds = p.version.seconds ?? Number(/data-duration="([\d.]+)"/.exec(html)?.[1] ?? 1)
    const cells = []
    await mkdir(dirname(sheet), { recursive: true })
    for (const [i, t] of frameTimes(seconds, req.frames).entries()) {
      const out = join(dirname(sheet), `frame-${i + 1}.png`)
      await host.run(
        { file: tools.tools.ffmpeg, args: keyframeArgs(video, t, out, FRAME_WIDTH, alpha) },
        { signal: ctx.signal },
      )
      cells.push({ src: out, label: clock(t), ...target.canvas })
    }
    const contactSheet = await makeContactSheet(host, {
      browser: tools.tools.browser,
      cells,
      columns: Math.min(4, cells.length),
      out: sheet,
      signal: ctx.signal,
    })
    await postFrames(ctx, {
      title: `Frames of ${p.output.title}`,
      caption: `${String(cells.length)} frames spread over ${clock(seconds)}.`,
      files: cells.slice(0, 12).map((c) => ({ path: c.src, label: c.label })),
    }).catch(() => undefined)
    return { findings, contactSheet }
  })
}

/** Logo (logo_verify): SVG checks on every SVG of the version, kit palette when applied, small-size sheet. */
export async function verifyLogo(req: VerifyRequest, host: CreativeHost): Promise<ToolOutcome> {
  const prepared = await prepare(req)
  if (!prepared.ok) return prepared.outcome
  const { p } = prepared
  const browser = await requireModule(req.ctx.modulePath, 'browser')
  if (!browser.ok) return missing(browser.error)
  const { ctx } = req
  return runPass(req, p, async (sheet) => {
    const files = versionFiles(ctx, p, /\.svg$/i)
    const kit = await sessionKit(ctx)
    const findings: VerifyFinding[] = []
    for (const file of files) {
      const text = await readFile(file, 'utf8').catch(() => '')
      const name = file.split(/[\\/]/).at(-1)!
      findings.push(...checkSvg(text, name))
      if (kit)
        findings.push(
          ...checkBrand([{ file: name, text }], kit).filter((f) => f.code === 'off-palette'),
        )
    }
    if (!files[0]) return { findings }
    const cells = LOGO_PREVIEW_SIZES.map((size) => ({
      src: files[0]!,
      label: `${size} px`,
      width: size,
      height: size,
    }))
    const contactSheet = await makeContactSheet(host, {
      browser: browser.path,
      cells,
      columns: cells.length,
      out: sheet,
      signal: ctx.signal,
    })
    return { findings, contactSheet }
  })
}
