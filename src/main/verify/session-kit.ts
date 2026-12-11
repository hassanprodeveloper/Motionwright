import type { BrandKit } from '@shared/brand-kit'
import type { ToolContext } from '../tools/types'
import { createBrandKitStore } from '../tools/packs/brand-kit/store'

/** The kit applied to the session when it still exists in `<dataDir>/kits/`; brand checks run only then. */
export async function sessionKit(
  ctx: Pick<ToolContext, 'session' | 'dataDir'>,
): Promise<BrandKit | undefined> {
  const id = ctx.session.state.brandKitId
  return id ? createBrandKitStore(ctx.dataDir).get(id) : undefined
}
