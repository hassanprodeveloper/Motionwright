import { defineRunner } from '../../types'
import type { JobRunner } from '../../types'
import { stub } from '../../../verify/stub'
import type { CreativeHost } from '../../../verify/host'
import { LogoExportPayload } from './inputs'

export const LOGO_EXPORT_KIND = 'logo.export'

/**
 * `logo.export` on the still lane: for each size, a page holding logo.svg at size x size (transparent or the
 * background colour; transparent needs `--default-background-color=00000000`) screenshotted by Chrome (requireModule(ctx.modulePath, 'browser')) via host.run (ctx.report "Size i of n"); missing browser →
 * throw with Setup hint; a size that writes no file throws. Adds a version: logo.svg first, then
 * logo-<size>.png ascending; note "export 64, 256… px".
 */
export const createLogoExportRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: LOGO_EXPORT_KIND,
    lane: 'still',
    payload: LogoExportPayload,
    run: async (payload, ctx) => stub(LOGO_EXPORT_KIND, payload, ctx, host),
  })

/** The static page that shows one SVG at exactly `size` px square on the background (no scripts). */
export const logoPageHtml: (svg: string, size: number, background: string) => string = (...args) =>
  stub('logoPageHtml', args)
