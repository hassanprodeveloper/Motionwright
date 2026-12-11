import type { EXPECTED_CORE_TOOLS } from './expected-tools'

type MemoryTool = Extract<(typeof EXPECTED_CORE_TOOLS)[number], `memory_${string}`>

/**
 * Memory requests (spec 055). The memory tools are core: always listed, never returned by `tools_find`,
 * so these are not search cases. They pin which core tool each phrasing should reach, and a test checks
 * each tool is core and absent from the search index.
 */
export const MEMORY_CASES: readonly (readonly [string, MemoryTool])[] = [
  ['remember that I make calm finance explainers for YouTube', 'memory_save'],
  ['from now on always use a British voice', 'memory_save'],
  ['never use red in my thumbnails, remember that', 'memory_save'],
  ['my channel is called Quiet Money, keep that in mind', 'memory_save'],
  ['I prefer short videos under 60 seconds, remember it', 'memory_save'],
  ['forget that I like red', 'memory_forget'],
  ['stop remembering my channel name', 'memory_forget'],
  ['delete what you know about my voice preference', 'memory_forget'],
  ['what do you remember about me', 'memory_read'],
  ['show me the full note about my pacing preference', 'memory_read'],
]
