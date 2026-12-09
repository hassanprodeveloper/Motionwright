import type { PlatformBrain } from './brain-port'
import { loadPlatformPacks } from './load'
import { createYoutubeBrain } from './youtube-brain'

// Bundled at build time like the style packs. Add a platform by adding a folder.
const files = import.meta.glob('../../../resources/platforms/*/{pack.json,guide.md,facts.json}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const packs = loadPlatformPacks(files, (message) => console.warn(message))

/** The platform brain built from the bundled packs. */
export const bundledBrain = (): PlatformBrain => createYoutubeBrain(packs)
