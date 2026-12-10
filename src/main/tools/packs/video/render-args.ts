import { notImplemented } from '../../../harness/not-implemented'
import type { HyperframesTools } from '../../../verify/modules'

/**
 * HyperFrames 0.10.25 process details, ported from `src/main/render/{hyperframes-args,progress}.ts` (Phase 1
 * moves the bodies and deletes the old files). All code, no model.
 */
export type RenderArgsInput = {
  compositionDir: string
  outFile: string
  stage: 'draft' | 'final'
  fps: number
}

/** `render <dir> -o <out> --quality draft|looks --fps 15|<fps>`: draft is always 15 fps. */
export const buildRenderArgs: (r: RenderArgsInput) => string[] = () =>
  notImplemented('buildRenderArgs')

/** Base env + ELECTRON_RUN_AS_NODE, HYPERFRAMES_{BROWSER,FFMPEG,FFPROBE}_PATH and every telemetry switch off. */
export const renderEnv: (
  tools: HyperframesTools,
  base?: Record<string, string | undefined>,
) => Record<string, string | undefined> = () => notImplemented('renderEnv')

/** `@hf-progress {"code","pct","done?","total?"}` → fraction 0..1 and a plain step ("Drawing frames 3 of 90"). */
export const parseProgressLine: (
  line: string,
) => { fraction: number; stage: string } | undefined = () => notImplemented('parseProgressLine')

/** The text after the last `✗` heading (stderr, then stdout), ANSI removed, project dir → <project>, home → ~. */
export const failureMessage: (
  stderr: string,
  stdout: string,
  projectDir: string,
  home?: string,
) => string = () => notImplemented('failureMessage')
