import { describe, expect, it } from 'vitest'
import { AskQuestionsInput } from '@shared/questions'
import { MAX_CORE_TOOLS, PackManifest, SUMMARY_MAX, ToolManifest } from '@shared/tools/manifest'
import { createStudioPack } from './index'
import { YOUTUBE_GUIDE } from './skill-youtube'

/** The fixed core set (BUILD-PLAN, Kernel v2 decisions). */
const FIXED_CORE = [
  'tools_find',
  'tools_load',
  'tools_run',
  'jobs_status',
  'studio_ask_questions',
  'studio_show_plan',
  'studio_update_brief',
  'studio_note',
  'studio_update_plan',
  'memory_save',
  'memory_forget',
  'memory_read',
]
import { liveStudioDeps } from './deps'
import { PlatformRules } from './platform-rules'
import { PLATFORM_RULES } from './platform-rules-data'
import { TARGETS } from './targets'

const pack = createStudioPack(liveStudioDeps)

describe('studio pack contract (spec 052)', () => {
  it('AC-1: every manifest is valid, versioned 1.0.0, studio_-prefixed, with ≥2 examples', () => {
    expect(PackManifest.safeParse(pack.manifest).success).toBe(true)
    for (const t of pack.tools) {
      expect(ToolManifest.safeParse(t.manifest).success).toBe(true)
      expect(t.manifest.name.startsWith('studio_')).toBe(true)
      expect(t.manifest.pack).toBe('studio')
      expect(t.manifest.version).toBe('1.0.0')
      expect(t.manifest.summary.length).toBeLessThanOrEqual(SUMMARY_MAX)
      expect(t.manifest.examples.length).toBeGreaterThanOrEqual(2)
      expect(t.manifest.label.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('AC-2: the core set is the fixed core set (BUILD-PLAN); studio owns five of them, the other two studio tools are not core', () => {
    expect(FIXED_CORE.length).toBeLessThanOrEqual(MAX_CORE_TOOLS)
    const core = pack.tools.filter((t) => t.manifest.core).map((t) => t.manifest.name)
    expect(core.sort()).toEqual(FIXED_CORE.filter((n) => n.startsWith('studio_')).sort())
    const rest = pack.tools.filter((t) => !t.manifest.core).map((t) => t.manifest.name)
    expect(rest.sort()).toEqual(['studio_check_platform_metadata', 'studio_destination_presets'])
    expect(pack.tools.every((t) => t.manifest.risk === 'local' && !t.manifest.async)).toBe(true)
  })

  it('AC-3: each question has 2-4 options', () => {
    const opts = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        i === 0
          ? { id: 'o0', label: 'A', recommended: true, reason: 'fits' }
          : { id: `o${i}`, label: `L${i}` },
      )
    const ask = (n: number) =>
      AskQuestionsInput.safeParse({
        questions: [{ id: 'q', header: 'Pick', question: 'Which?', options: opts(n) }],
      })
    expect([1, 2, 4, 5].map((n) => ask(n).success)).toEqual([false, true, true, false])
  })

  it('AC-3: questions input takes 1-4 questions, first option recommended with a reason, unique ids', () => {
    const q = (id: string, first = { id: 'a', label: 'A', recommended: true, reason: 'fits' }) => ({
      id,
      header: 'Format',
      question: 'Which format?',
      options: [first, { id: 'b', label: 'B' }],
    })
    expect(AskQuestionsInput.safeParse({ questions: [q('x')] }).success).toBe(true)
    expect(AskQuestionsInput.parse({ questions: [q('x')] }).questions[0]?.allowOther).toBe(true)
    expect(AskQuestionsInput.safeParse({ questions: [] }).success).toBe(false)
    expect(
      AskQuestionsInput.safeParse({ questions: ['a', 'b', 'c', 'd', 'e'].map((i) => q(i)) })
        .success,
    ).toBe(false)
    expect(AskQuestionsInput.safeParse({ questions: [q('x'), q('x')] }).success).toBe(false)
    expect(
      AskQuestionsInput.safeParse({
        questions: [q('x', { id: 'a', label: 'A', recommended: true, reason: '' })],
      }).success,
    ).toBe(false)
    expect(
      AskQuestionsInput.safeParse({ questions: [q('x', { id: 'a', label: 'A' } as never)] })
        .success,
    ).toBe(false)
  })

  it('AC-10: platform rules cover every design target id and documented limits cite an https page and a date', () => {
    expect(Object.keys(PLATFORM_RULES).sort()).toEqual(TARGETS.map((t) => t.id).sort())
    for (const rules of Object.values(PLATFORM_RULES)) {
      expect(PlatformRules.safeParse(rules).success).toBe(true)
      for (const l of rules.limits)
        if (l.status === 'documented')
          expect(l.source?.startsWith('https://') && l.checkedAt).toBeTruthy()
    }
  })

  it('AC-32: the skill names every core tool and contains the YouTube guide', () => {
    for (const t of pack.tools.filter((x) => x.manifest.core))
      expect(pack.skill).toContain(t.manifest.name)
    expect(pack.skill).toContain(YOUTUBE_GUIDE)
  })
})
