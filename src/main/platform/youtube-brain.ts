import type { PlatformBrain } from './brain-port'
import { checkMetadata } from './checks'
import type { LoadedPack } from './load'

/** The bundled pack whose destinations cover the request. Reads nothing at run time and makes no request. */
export function createYoutubeBrain(packs: readonly LoadedPack[]): PlatformBrain {
  const packFor = (destination: string): LoadedPack | undefined =>
    packs.find((p) => (p.pack.destinations as string[]).includes(destination))
  return {
    guidance: ({ destination }) => {
      const p = packFor(destination)
      return p ? { guide: p.guide, facts: p.facts } : null
    },
    check: (input) => (packFor(input.destination) ? checkMetadata(input) : []),
  }
}
