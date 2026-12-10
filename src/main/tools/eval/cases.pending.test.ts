import { describe, expect, it } from 'vitest'
import { ToolName } from '@shared/tools/manifest'
import { toolPrefix } from '@shared/tools/platform'
import { loadDefaultPacks } from '../registry'
import { EVAL_CASES } from './cases'
import { EXPECTED_CORE_TOOLS, EXPECTED_TOOLS } from './expected-tools'

describe('spec 048 search eval fixture', () => {
  it('AC-36 has at least 100 cases with valid, non-core names in their pack prefix', () => {
    expect(EVAL_CASES.length).toBeGreaterThanOrEqual(100)
    for (const [pack, names] of Object.entries(EXPECTED_TOOLS))
      for (const n of names) {
        expect(ToolName.safeParse(n).success).toBe(true)
        expect(n.startsWith(toolPrefix(pack))).toBe(true)
      }
    const requests = EVAL_CASES.map((c) => c.request.toLowerCase())
    expect(new Set(requests).size).toBe(requests.length)
  })

  it('AC-36 covers every pack and every expected non-core tool at least once', () => {
    const used = new Set(EVAL_CASES.flatMap((c) => c.expected))
    for (const names of Object.values(EXPECTED_TOOLS))
      for (const n of names) expect(used.has(n)).toBe(true)
  })

  it('AC-36 covers the creator topics of the PRD', () => {
    const all = EVAL_CASES.map((c) => c.request).join('\n')
    for (const topic of [
      /video/i,
      /thumbnail/i,
      /poster/i,
      /\bad\b/i,
      /logo/i,
      /brand kit/i,
      /voice/i,
      /music/i,
      /caption/i,
      /search/i,
      /preset/i,
      /title/i,
    ])
      expect(all).toMatch(topic)
  })

  it('AC-36 the real packs ship every expected tool, and the expected core tools as core', () => {
    const tools = loadDefaultPacks().flatMap((p) => p.tools.map((t) => t.manifest))
    const byName = new Map(tools.map((m) => [m.name, m]))
    for (const n of Object.values(EXPECTED_TOOLS).flat()) expect(byName.get(n)?.core).toBe(false)
    for (const n of EXPECTED_CORE_TOOLS) expect(byName.get(n)?.core).toBe(true)
  })
})
