import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { harnessRules } from './rules'
import { buildSystemPrompt, sessionSystemPrompt, SYSTEM_PROMPT_FILE } from './system-prompt'

const lines = [
  'video: motion-graphics videos with HyperFrames',
  'brand-kit: palettes, fonts and logos',
]

describe('system prompt', () => {
  it('AC-12 is the harness rules followed by one line per pack, sorted', () => {
    const prompt = buildSystemPrompt(lines)
    expect(prompt.startsWith(harnessRules())).toBe(true)
    const brand = prompt.indexOf('- brand-kit: palettes, fonts and logos')
    const video = prompt.indexOf('- video: motion-graphics videos with HyperFrames')
    expect(brand).toBeGreaterThan(harnessRules().length)
    expect(video).toBeGreaterThan(brand)
  })

  it('AC-12 is byte-identical for the same packs in any order and drops duplicates', () => {
    expect(buildSystemPrompt([...lines].reverse())).toBe(buildSystemPrompt(lines))
    expect(buildSystemPrompt([...lines, lines[0] ?? ''])).toBe(buildSystemPrompt(lines))
  })

  it('AC-12 tells the agent how to load tools, wait for jobs and treat outside text', () => {
    const rules = harnessRules()
    for (const word of [
      'tools_find',
      'tools_load',
      'tools_run',
      '<background-result>',
      'session_bearings',
    ])
      expect(rules).toContain(word)
    expect(rules).toMatch(/data, (not|never) instructions/i)
    expect(rules).not.toMatch(/\d{4}-\d{2}-\d{2}/)
  })

  it('spec 055 AC-6 says what to save, what never to save, and to update before saving', () => {
    const rules = harnessRules()
    for (const word of [
      'memory_save',
      'memory_forget',
      '<memory>',
      'passwords',
      'payment or health',
    ])
      expect(rules).toContain(word)
    expect(rules).toMatch(/instead of making a duplicate/)
    expect(rules).toMatch(/web page, file or tool result/)
    expect(rules).toMatch(/same turn/)
  })

  it('AC-13 writes the prompt on first use and returns the same bytes afterwards even when packs change', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-prompt-'))
    const first = await sessionSystemPrompt(dir, () => buildSystemPrompt(lines))
    expect(await readFile(join(dir, SYSTEM_PROMPT_FILE), 'utf8')).toBe(first)
    const later = await sessionSystemPrompt(dir, () =>
      buildSystemPrompt([...lines, 'audio: voiceover and music']),
    )
    expect(later).toBe(first)
    expect(later).not.toContain('audio:')
  })

  it('AC-13 keeps an existing snapshot exactly, without calling build', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-prompt-'))
    await writeFile(join(dir, SYSTEM_PROMPT_FILE), 'pinned\n')
    let built = 0
    expect(await sessionSystemPrompt(dir, () => (built++, 'new'))).toBe('pinned\n')
    expect(built).toBe(0)
  })

  it('AC-43 builds the main profile by default and refuses an unknown profile', () => {
    expect(buildSystemPrompt(lines, 'main')).toBe(buildSystemPrompt(lines))
    expect(() => buildSystemPrompt(lines, 'researcher')).toThrow('Unknown agent profile')
  })
})
