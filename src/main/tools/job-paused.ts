/**
 * A resumable runner throws this at a part boundary when `ctx.pauseRequested()` is true. The queue saves
 * the job as `paused` (progress and checkpoints kept) instead of `failed` (spec 054 AC-21).
 */
export class JobPaused extends Error {
  constructor() {
    super('The job was paused at a part boundary.')
    this.name = 'JobPaused'
  }
}
