/**
 * Brand kit store and its adapters (spec 051): the file store over `<data>/kits/`, the rollback hook for W7
 * (`restoreKit`), the bearings text for W1 (`brandSummary`) and the default narrator for W6 (`brandVoice`).
 */
export { createBrandKitStore, kitsDir } from './kit-files'
export type { BrandKitStore, StoreDeps } from './kit-files'
export { KIT_SNAPSHOT, brandSummary, brandVoice, restoreKit } from './kit-adapters'
export { kitSummary, kitText } from './kit-text'
