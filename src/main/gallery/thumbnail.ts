import { stat } from 'node:fs/promises'

/** Makes a JPEG still of a video. Never throws: false means "show a placeholder" (spec 006). */
export type Thumbnailer = {
  make: (video: string, out: string) => Promise<boolean>
}

/** Runs a program and rejects when it exits with an error. */
export type Run = (file: string, args: string[]) => Promise<void>

/** One JPEG frame, 480 wide, taken `atSeconds` into the clip (the first frame when 0). */
export function thumbnailArgs(video: string, out: string, atSeconds: number): string[] {
  return [
    '-y',
    '-loglevel',
    'error',
    ...(atSeconds > 0 ? ['-ss', String(atSeconds)] : []),
    '-i',
    video,
    '-frames:v',
    '1',
    '-vf',
    'scale=480:-2',
    '-q:v',
    '4',
    out,
  ]
}

const exists = (file: string): Promise<boolean> =>
  stat(file).then(
    () => true,
    () => false,
  )

type Deps = { ffmpegPath: () => Promise<string | undefined>; run: Run }

/**
 * Thumbnails with the ffmpeg the setup page installed. A frame at 1 s, or the first frame when the clip is
 * shorter (ffmpeg then exits cleanly without writing a file). Calls run one at a time.
 */
export function createFfmpegThumbnailer({ ffmpegPath, run }: Deps): Thumbnailer {
  let tail: Promise<unknown> = Promise.resolve()

  async function work(video: string, out: string): Promise<boolean> {
    try {
      const ffmpeg = await ffmpegPath()
      if (!ffmpeg) return false
      for (const at of [1, 0]) {
        await run(ffmpeg, thumbnailArgs(video, out, at))
        if (await exists(out)) return true
      }
    } catch {
      // A missing tool or a broken file is a placeholder, not an error.
    }
    return false
  }

  return {
    make: (video, out) => {
      const next = tail.then(() => work(video, out))
      tail = next
      return next
    },
  }
}
