const STAGES: Record<string, string> = {
  compile: 'Preparing the composition',
  extract_video: 'Preparing footage',
  process_audio: 'Preparing audio',
  start_browsers: 'Starting the browser',
  capture: 'Drawing frames',
  encode: 'Encoding video',
  assemble: 'Finishing the file',
}

/**
 * Hyperframes 0.10.25 prints one `@hf-progress {"code","pct","done?","total?"}` line per step on stdout, among
 * decorative bars (verified by running it). `pct` runs 0 to 99. Anything else yields undefined.
 */
export function parseProgressLine(line: string): { fraction: number; stage: string } | undefined {
  if (!line.startsWith('@hf-progress ')) return undefined
  try {
    const raw = JSON.parse(line.slice('@hf-progress '.length)) as Record<string, unknown>
    const { code, pct, done, total } = raw
    if (typeof pct !== 'number') return undefined
    const base = (typeof code === 'string' && STAGES[code]) || 'Rendering'
    const counted =
      (code === 'capture' || code === 'encode') &&
      typeof done === 'number' &&
      typeof total === 'number'
    const stage = counted && code === 'capture' ? `${base} ${done} of ${total}` : base
    return { fraction: Math.min(1, Math.max(0, pct / 100)), stage }
  } catch {
    return undefined
  }
}
