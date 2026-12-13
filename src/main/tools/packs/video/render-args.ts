import { homedir } from 'node:os'
import type { HyperframesTools } from '../../../verify/modules'
import { pickEnv } from '../../../security/env-allowlist'

/**
 * HyperFrames 0.10.25 process details, ported from `src/main/render/{hyperframes-args,progress}.ts`.
 * All code, no model.
 */
export type RenderArgsInput = {
  compositionDir: string
  outFile: string
  stage: 'draft' | 'final'
  fps: number
  /** Transparent output: `webm` (VP9 with alpha) or `prores` (ProRes 4444 .mov). Omit for the opaque MP4. */
  alpha?: AlphaFormat
}

export type AlphaFormat = 'webm' | 'prores'

/** `<stage>.mp4`, or `<stage>.webm` / `<stage>.mov` for a transparent render. */
export const alphaFileName = (stage: 'draft' | 'final', alpha: AlphaFormat | undefined): string =>
  `${stage}.${alpha === 'webm' ? 'webm' : alpha === 'prores' ? 'mov' : 'mp4'}`

/**
 * `render <dir> -o <out> --quality draft|looks --fps 15|<fps>`: draft is always 15 fps. With `alpha`, adds
 * `--format webm` (VP9 yuva420p) or `--format mov --prores-profile 4444` (alpha kept); HyperFrames 0.10.25
 * captures the page with a transparent background for those formats (spec 061 Q3).
 */
export function buildRenderArgs(r: RenderArgsInput): string[] {
  const draft = r.stage === 'draft'
  return [
    'render',
    r.compositionDir,
    '-o',
    r.outFile,
    '--quality',
    draft ? 'draft' : 'looks',
    '--fps',
    draft ? '15' : String(r.fps),
    ...(r.alpha === 'webm' ? ['--format', 'webm'] : []),
    ...(r.alpha === 'prores' ? ['--format', 'mov', '--prores-profile', '4444'] : []),
  ]
}

/** Base env + ELECTRON_RUN_AS_NODE, HYPERFRAMES_{BROWSER,FFMPEG,FFPROBE}_PATH and every telemetry switch off. */
export function renderEnv(
  tools: HyperframesTools,
  base: Record<string, string | undefined> = process.env,
): Record<string, string | undefined> {
  return {
    ...pickEnv(base),
    ELECTRON_RUN_AS_NODE: '1',
    HYPERFRAMES_BROWSER_PATH: tools.browser,
    HYPERFRAMES_FFMPEG_PATH: tools.ffmpeg,
    HYPERFRAMES_FFPROBE_PATH: tools.ffprobe,
    HYPERFRAMES_NO_TELEMETRY: '1',
    HF_CLI_TELEMETRY_DISABLED: '1',
    DO_NOT_TRACK: '1',
  }
}

const STAGES: Record<string, string> = {
  compile: 'Preparing the composition',
  extract_video: 'Preparing footage',
  process_audio: 'Preparing audio',
  start_browsers: 'Starting the browser',
  capture: 'Drawing frames',
  encode: 'Encoding video',
  assemble: 'Finishing the file',
}

/** `@hf-progress {"code","pct","done?","total?"}` → fraction 0..1 and a plain step ("Drawing frames 3 of 90"). */
export function parseProgressLine(line: string): { fraction: number; stage: string } | undefined {
  if (!line.startsWith('@hf-progress ')) return undefined
  try {
    const raw = JSON.parse(line.slice('@hf-progress '.length)) as Record<string, unknown>
    const { code, pct, done, total } = raw
    if (typeof pct !== 'number') return undefined
    const base = (typeof code === 'string' && STAGES[code]) || 'Rendering'
    const counted = code === 'capture' && typeof done === 'number' && typeof total === 'number'
    const stage = counted ? `${base} ${done} of ${total}` : base
    return { fraction: Math.min(1, Math.max(0, pct / 100)), stage }
  } catch {
    return undefined
  }
}

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g

/** The text after the last `✗` heading (stderr, then stdout), ANSI removed, project dir → <project>, home → ~. */
export function failureMessage(
  stderr: string,
  stdout: string,
  projectDir: string,
  home: string = homedir(),
): string {
  const clean = (t: string): string =>
    t.replace(ANSI, '').split(projectDir).join('<project>').split(home).join('~')
  for (const text of [clean(stderr), clean(stdout)]) {
    const lines = text.split(/\r?\n/)
    const i = lines.findLastIndex((l) => l.trimStart().startsWith('✗'))
    if (i >= 0) {
      const body = lines
        .slice(i)
        .map((l) => l.replace(/^\s*✗\s*/, '').trim())
        .filter((l) => l && !/^Try --docker/.test(l))
        .join('\n')
      if (body) return body.slice(0, 1500)
    }
  }
  const tail = clean(stderr || stdout)
    .trim()
    .slice(-1200)
  return tail || 'The renderer stopped without a message.'
}
