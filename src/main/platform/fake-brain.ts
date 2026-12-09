import type { Fact } from '@shared/platform'
import type { MetadataInput, PlatformBrain } from './brain-port'
import { checkMetadata } from './checks'

const FACT: Fact = {
  id: 'fake',
  text: 'A fake fact.',
  url: 'https://example.test/fact',
  page: 'Fake page',
  fetched: '2026-12-09',
}

/** In-memory brain for tests: covers the YouTube destinations and records every check call. */
export function createFakeBrain(): PlatformBrain & { calls: MetadataInput[] } {
  const calls: MetadataInput[] = []
  const covers = (d: string): boolean => d === 'youtube-video' || d === 'youtube-short'
  return {
    calls,
    guidance: ({ destination }) =>
      covers(destination) ? { guide: 'A fake guide.', facts: [FACT] } : null,
    check: (input) => {
      calls.push(input)
      if (!covers(input.destination)) return []
      return checkMetadata(input)
    },
  }
}
