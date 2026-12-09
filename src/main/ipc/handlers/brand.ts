import { listStyles } from '../../knowledge'
import type { BrandService } from '../../brand/service'
import type { IpcHandlers } from '../register'

type BrandChannel = Extract<keyof IpcHandlers, `brand:${string}`>

export const brandHandlers = (brand: BrandService): Pick<IpcHandlers, BrandChannel> => ({
  'brand:list': () => brand.list(),
  'brand:get': ({ id }) => brand.get(id),
  'brand:create': (input) => brand.create(input),
  'brand:update': ({ id, ...input }) => brand.update(id, input),
  'brand:duplicate': ({ id }) => brand.duplicate(id),
  'brand:importAsset': ({ id, role }) => brand.importAsset(id, role),
  'brand:clearAsset': ({ id, role }) => brand.clearAsset(id, role),
  'brand:usage': ({ id }) => brand.usage(id),
  'brand:delete': ({ id }) => brand.remove(id),
  'brand:styles': () => listStyles().map(({ id, name }) => ({ id, name })),
  'brand:assetUrl': ({ id, role }) => brand.assetUrl(id, role),
})
