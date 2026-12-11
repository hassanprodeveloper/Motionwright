/** Runs a program (ffmpeg) and waits; throws when it fails. */
export type Run = (file: string, args: string[]) => Promise<unknown>
