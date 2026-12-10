import { describe, expect, it } from 'vitest'
import { AskQuestionsInput } from '@shared/questions'
import { DESTINATION_IDS, Destination } from '@shared/studio-destinations'
import { DESTINATIONS } from '@shared/studio-destinations-all'
import { MAX_CORE_TOOLS, PackManifest, SUMMARY_MAX, ToolManifest } from '@shared/tools/manifest'
import { createStudioPack } from './index'
import { liveStudioDeps } from './deps'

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

  it('AC-2: exactly five core tools, leaving room for discovery and jobs tools', () => {
    const core = pack.tools.filter((t) => t.manifest.core).map((t) => t.manifest.name)
    expect(core.sort()).toEqual(
      [
        'studio_ask_questions',
        'studio_note',
        'studio_show_plan',
        'studio_update_brief',
        'studio_update_plan',
      ].sort(),
    )
    expect(core.length + 3 + 1).toBeLessThanOrEqual(MAX_CORE_TOOLS)
    expect(pack.tools.every((t) => t.manifest.risk === 'local' && !t.manifest.async)).toBe(true)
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

  it('AC-10: destination presets cover every id, parse, and documented limits cite an https page', () => {
    expect(DESTINATIONS.map((d) => d.id)).toEqual([...DESTINATION_IDS])
    for (const d of DESTINATIONS) {
      expect(Destination.safeParse(d).success).toBe(true)
      for (const l of d.limits)
        if (l.status === 'documented')
          expect(l.source?.startsWith('https://') && l.checkedAt).toBeTruthy()
    }
    for (const id of ['tiktok-video', 'instagram-story', 'youtube-thumbnail', 'ad-square'] as const)
      expect(DESTINATIONS.some((d) => d.id === id)).toBe(true)
  })

  it('AC-32: the skill names every core tool', () => {
    for (const t of pack.tools.filter((x) => x.manifest.core))
      expect(pack.skill).toContain(t.manifest.name)
  })
})
