import type { DesignTarget, Size, VideoTarget } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { ToolContext } from '../tools/types'
import { notImplemented } from '../harness/not-implemented'
import type { CreativeHost } from './host'

/**
 * What every verify tool passes in. Only the output's current version is verified (its sources in the work
 * folder match it); a `versionId` other than current → error "only the current version can be verified".
 * Sources come from the version's `source` (kernel v2), relative to the session folder; none → error
 * "render it again".
 */
export type VerifyRequest = { ctx: ToolContext; outputId: string; versionId?: string }

/**
 * Still (image_verify): take a pass → error outcome when used up; unknown output/version → error with fix
 * (no pass counted). Measure the source pages in Chrome (ctx.modulePath('browser')); run overflow, safe area,
 * contrast, small text, and the brand check when `session.state.brandKitId` names a kit in
 * `<dataDir>/kits/`; contact sheet of the version's pages. `canvas` overrides the target's for custom sizes.
 */
export const verifyStill: (
  req: VerifyRequest,
  target: DesignTarget,
  canvas: Size,
  host: CreativeHost,
) => Promise<ToolOutcome> = () => notImplemented('verifyStill')

/**
 * Video (video_verify): take a pass; `hyperframes lint` + timing + canvas checks on the composition; brand
 * check (colours and fonts) on its HTML/CSS sources when the session has a kit; `frames` keyframes of the version's video via ffmpeg; contact sheet labelled with times.
 */
export const verifyVideo: (
  req: VerifyRequest & { frames: number },
  target: VideoTarget,
  host: CreativeHost,
) => Promise<ToolOutcome> = () => notImplemented('verifyVideo')

/**
 * Logo (logo_verify): take a pass; SVG checks on every SVG of the version, plus the brand palette check
 * (fills/strokes outside the kit palette) when the session has a kit; sheet at LOGO_PREVIEW_SIZES.
 */
export const verifyLogo: (req: VerifyRequest, host: CreativeHost) => Promise<ToolOutcome> = () =>
  notImplemented('verifyLogo')
