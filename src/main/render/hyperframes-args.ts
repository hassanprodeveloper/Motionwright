import { homedir } from 'node:os'
import type { RenderRequest } from './port'

export type RenderTools = { browser: string; ffmpeg: string; ffprobe: string }

/**
 * Arguments for `hyperframes render` (0.10.25, verified). Draft uses the tool's draft quality at 15 fps; it
 * cannot render below the composition canvas, so the draft is rough rather than smaller. Final is full quality.
 */
export function buildRenderArgs(r: Omit<RenderRequest, 'signal'>): string[] {
  const draft = r.stage === 'draft'
  return [
    'render',
    r.compositionDir,
    '-o',
    r.outFile,
    '--quality',
    draft ? 'draft' : 'looks',
    '--fps',
    draft ? '15' : String(r.fps ?? 30),
  ]
}

/** Environment for the render process: our own tools, the app's Node mode, and no telemetry (local-first, ADR 0002). */
export function renderEnv(
  tools: RenderTools,
  base: Record<string, string | undefined> = process.env,
): Record<string, string | undefined> {
  return {
    ...base,
    ELECTRON_RUN_AS_NODE: '1',
    HYPERFRAMES_BROWSER_PATH: tools.browser,
    HYPERFRAMES_FFMPEG_PATH: tools.ffmpeg,
    HYPERFRAMES_FFPROBE_PATH: tools.ffprobe,
    HYPERFRAMES_NO_TELEMETRY: '1',
    HF_CLI_TELEMETRY_DISABLED: '1',
    DO_NOT_TRACK: '1',
  }
}

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g

/**
 * The human message of a failed render: what follows the tool's `✗` heading on stderr (or stdout), else the
 * tail of the output. Paths are shortened so the text suits the agent and the user.
 */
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
