import { createBrandKitStore } from './kit-files'
import { createDraftStore } from './drafts'
import { createOptionRegistry } from '../../../brand/options'
import type { FontGate } from '../../../fonts/gate'
import type { FontLibrary } from '../../../fonts/library'
import type { SystemFonts } from '../../../fonts/system-fonts'
import type { ToolContext } from '../../types'
import type { ChoiceDeps } from './choices'

/** What the font tools need from the app (spec 057); tests pass fakes, `compose` passes the real ones. */
export type BrandPorts = {
  gate: Pick<FontGate, 'ensure'>
  system: Pick<SystemFonts, 'has'>
  library: Pick<FontLibrary, 'find'>
}

/** Without the app (catalogue listings, tests): no font is installed and none can be downloaded. */
export const NO_FONTS: BrandPorts = {
  gate: {
    ensure: async (family) => ({
      family,
      state: 'unusable',
      message: `${family} cannot be checked here.`,
    }),
  },
  system: { has: async () => false },
  library: { find: async () => undefined },
}

/** The deps of a choice (palette or font) for the chat the tool runs in. */
export const choiceDepsOf = (ctx: ToolContext, ports: BrandPorts): ChoiceDeps => ({
  kits: createBrandKitStore(ctx.dataDir),
  drafts: createDraftStore(ctx.dataDir),
  registry: createOptionRegistry(ctx.sessionDir),
  gate: ports.gate,
})
