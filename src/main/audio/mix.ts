export type MixInput = {
  /** Narration or a recording; played at full level. */
  narration?: string
  /** Background track. */
  music?: string
  /** Length of the video in seconds; the soundtrack is cut or padded to it. */
  seconds: number
  out: string
}

export type Run = (file: string, args: string[]) => Promise<unknown>

const STEREO = 'aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo'
const num = (n: number): string => String(Math.round(n * 1000) / 1000)

/**
 * ffmpeg arguments that build the one soundtrack of a video: narration at full level; music at -20 dB that
 * ducks a further 8 dB or so while narration speaks; music alone at -14 dB; a one second fade out at the end.
 */
export function buildMixArgs(input: MixInput): string[] {
  const { narration, music, seconds, out } = input
  if (!narration && !music) throw new Error('There is nothing to mix.')
  const fade = `afade=t=out:st=${num(Math.max(0, seconds - 1))}:d=1`
  const inputs = [narration, music].flatMap((f) => (f ? ['-i', f] : []))
  let graph: string
  if (narration && music)
    graph = [
      `[0:a]${STEREO},asplit=2[voice][key]`,
      `[1:a]${STEREO},volume=-20dB,${fade}[bed]`,
      '[bed][key]sidechaincompress=threshold=0.02:ratio=8:attack=30:release=600:makeup=1[ducked]',
      '[voice][ducked]amix=inputs=2:duration=longest:normalize=0[out]',
    ].join(';')
  else if (music) graph = `[0:a]${STEREO},volume=-14dB,${fade}[out]`
  else graph = `[0:a]${STEREO}[out]`
  return [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    ...inputs,
    '-filter_complex',
    graph,
    '-map',
    '[out]',
    '-t',
    num(seconds),
    '-c:a',
    'pcm_s16le',
    out,
  ]
}

/** Builds `audio/soundtrack.wav` with ffmpeg run as a separate process (ADR 0015). */
export async function mixSoundtrack(input: MixInput & { ffmpeg: string; run: Run }): Promise<void> {
  try {
    await input.run(input.ffmpeg, buildMixArgs(input))
  } catch (error) {
    if (error instanceof Error && error.message === 'There is nothing to mix.') throw error
    throw new Error('Could not mix the soundtrack. Check that the render tools are installed.', {
      cause: error,
    })
  }
}
