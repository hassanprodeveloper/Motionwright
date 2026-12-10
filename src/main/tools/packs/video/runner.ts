import { defineRunner } from '../../types'
import type { JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { stub } from '../../../verify/stub'
import { VideoRenderPayload } from './inputs'

export const VIDEO_RENDER_KIND = 'video.render'

/**
 * `video.render` on the render lane. tools = hyperframesTools(ctx.modulePath) (missing → throw "<X> is not
 * installed. Open Setup to install it, then retry."); run `process.execPath [script, ...buildRenderArgs]` with
 * renderEnv via host.run, rendering `<sessionDir>/work/video/<name>` to `<work>/renders/<stage>.mp4`; each
 * stdout line → parseProgressLine → ctx.report({ step, progress }); exit ≠ 0 → throw failureMessage; exit 0
 * without file → throw "wrote no video file". Then ctx.outputs.create (kind video, destination = target,
 * title, files [mp4, plus `<work>/audio/captions.json` when composition.json has audio and the file exists])
 * when no outputId, else addVersion; meta { width, height, seconds, note "draft"|"final",
 * source: composition files relative to the session folder }. Returns summary + the version handle.
 */
export const createVideoRenderRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: VIDEO_RENDER_KIND,
    lane: 'render',
    payload: VideoRenderPayload,
    run: async (payload, ctx) => stub(VIDEO_RENDER_KIND, payload, ctx, host),
  })
