import { exists } from '../assets/disk'

/** Runs a program to the end; rejects with its stderr on a non-zero exit. Real one wraps `execFile`. */
export type RunProgram = (bin: string, args: string[], signal?: AbortSignal) => Promise<void>

export type ThumbnailDeps = {
  /** Kernel `modulePath('ffmpeg')`: the ffmpeg binary, or undefined when the module is not installed. */
  modulePath: (moduleId: string) => Promise<string | undefined>
  run: RunProgram
}

/** Long edge of a gallery thumbnail, px. */
export const THUMB_EDGE = 480

/**
 * ffmpeg arguments for one JPEG frame: seek to `min(1, seconds / 2)` (0.5 s when unknown), one frame,
 * scaled so the long edge is THUMB_EDGE, quality 4, overwrite: `-ss <t> -i <video> -frames:v 1 -vf
 * scale='if(gt(iw,ih),480,-2)':'if(gt(iw,ih),-2,480)' -q:v 4 -y <target>`. `<t>` is `String(seconds)`. Pure.
 */
export const thumbnailArgs = (video: string, target: string, seconds?: number): string[] => {
  const at = seconds === undefined ? 0.5 : Math.min(1, seconds / 2)
  const edge = String(THUMB_EDGE)
  return [
    '-ss',
    String(at),
    '-i',
    video,
    '-frames:v',
    '1',
    '-vf',
    `scale='if(gt(iw,ih),${edge},-2)':'if(gt(iw,ih),-2,${edge})'`,
    '-q:v',
    '4',
    '-y',
    target,
  ]
}

/**
 * Makes `<vN>/thumb.jpg` for a video version once (review round 1: thumbnails are W7's). Returns true when
 * the thumbnail exists afterwards. An existing target is not remade; no ffmpeg module or a failed run
 * returns false (the card shows the kind icon) and never throws. Runs one at a time.
 */
export function createThumbnailer(
  deps: ThumbnailDeps,
): (video: string, target: string, seconds?: number) => Promise<boolean> {
  let tail: Promise<unknown> = Promise.resolve()
  const work = async (video: string, target: string, seconds?: number): Promise<boolean> => {
    try {
      if (await exists(target)) return true
      const ffmpeg = await deps.modulePath('ffmpeg')
      if (!ffmpeg) return false
      await deps.run(ffmpeg, thumbnailArgs(video, target, seconds))
      return await exists(target)
    } catch {
      return false
    }
  }
  return (video, target, seconds) => {
    const next = tail.then(() => work(video, target, seconds))
    tail = next
    return next
  }
}
