import type { IpcHandlers } from '../register'

type BrandChannel = Extract<keyof IpcHandlers, `brand:${string}`>

const notYet = (): never => {
  throw new Error('Brand kits are not available yet.')
}

/** Placeholder until the brand service is wired (spec 010, task 6). */
export const brandHandlers = (): Pick<IpcHandlers, BrandChannel> => ({
  'brand:list': notYet,
  'brand:get': notYet,
  'brand:create': notYet,
  'brand:update': notYet,
  'brand:duplicate': notYet,
  'brand:importAsset': notYet,
  'brand:clearAsset': notYet,
  'brand:usage': notYet,
  'brand:delete': notYet,
  'brand:assetUrl': notYet,
})
