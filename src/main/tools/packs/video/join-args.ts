import { z } from 'zod'

/** ffmpeg and ffprobe details of `video_join` (spec 054). All code, no model. */

const Stream = z.object({
  codec_type: z.string(),
  codec_name: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  pix_fmt: z.string().optional(),
  r_frame_rate: z.string().optional(),
  sample_rate: z.string().optional(),
  channels: z.number().optional(),
})
const Probe = z.object({
  streams: z.array(Stream),
  format: z.object({ duration: z.coerce.number().optional() }).optional(),
})

export type Probed = { seconds: number; hasAudio: boolean; signature: string }

export const probeArgs = (file: string): string[] => [
  '-v',
  'error',
  '-print_format',
  'json',
  '-show_streams',
  '-show_format',
  file,
]

/** Length and a signature of the codecs and settings that must match for a stream copy. */
export function parseProbe(stdout: string): Probed | undefined {
  try {
    const p = Probe.parse(JSON.parse(stdout))
    const video = p.streams.find((s) => s.codec_type === 'video')
    const audio = p.streams.find((s) => s.codec_type === 'audio')
    const seconds = p.format?.duration
    if (!video || !seconds || seconds <= 0) return undefined
    const v = [video.codec_name, video.width, video.height, video.pix_fmt, video.r_frame_rate]
    const a = audio ? [audio.codec_name, audio.sample_rate, audio.channels] : []
    return { seconds, hasAudio: !!audio, signature: JSON.stringify([v, a]) }
  } catch {
    return undefined
  }
}

/** The ffconcat list: relative paths only, so the demuxer's default safe mode accepts it. */
export const concatList = (relativePaths: readonly string[]): string =>
  `ffconcat version 1.0\n${relativePaths.map((p) => `file '${p.replaceAll("'", "'\\''")}'`).join('\n')}\n`

export type JoinArgs = {
  list: string
  outFile: string
  /** Stream copy when every segment has the same settings; else they are re-encoded to the target canvas. */
  copy: boolean
  audioFile?: string | undefined
  /** Total length of the segments. */
  seconds: number
  segmentsHaveAudio: boolean
  canvas: { width: number; height: number }
  fps: number
}

export function buildJoinArgs(j: JoinArgs): string[] {
  const args = ['-y', '-f', 'concat', '-i', j.list]
  if (j.audioFile) args.push('-i', j.audioFile)
  args.push('-map', '0:v:0')
  if (j.audioFile) args.push('-map', '1:a:0')
  else if (j.segmentsHaveAudio) args.push('-map', '0:a:0')
  if (j.copy) args.push('-c:v', 'copy')
  else {
    const { width: w, height: h } = j.canvas
    const fit = `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${j.fps}`
    args.push('-vf', fit, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18')
  }
  const sound = j.audioFile ? 'aac' : j.segmentsHaveAudio ? (j.copy ? 'copy' : 'aac') : undefined
  if (sound) args.push('-c:a', sound)
  if (j.audioFile) args.push('-t', String(j.seconds)) // the voiceover never lengthens or shortens the video
  return [...args, '-movflags', '+faststart', j.outFile]
}
