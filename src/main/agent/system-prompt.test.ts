import { describe, expect, it } from 'vitest'
import { agentTools } from '@shared/agent-tools'
import { MAX_VIDEO_SECONDS } from '@shared/canvas'
import { SYSTEM_PROMPT } from './system-prompt'

describe('system prompt', () => {
  it('states the scope rule, the locked fields and the tool-only rule', () => {
    expect(SYSTEM_PROMPT).toMatch(/decline/i)
    expect(SYSTEM_PROMPT).toMatch(/locked/i)
    expect(SYSTEM_PROMPT).toMatch(/only .*tools/i)
  })
  it('uses the glossary words and avoids banned ones', () => {
    expect(SYSTEM_PROMPT).toContain('generation')
    expect(SYSTEM_PROMPT).not.toMatch(/\bproject\b/i)
  })
  it('explains the build rules: files, draft render, fixing errors, and that the app makes the final', () => {
    expect(SYSTEM_PROMPT).toMatch(/write_files/)
    expect(SYSTEM_PROMPT).toMatch(/render/)
    expect(SYSTEM_PROMPT).toMatch(/draft/i)
    expect(SYSTEM_PROMPT).toMatch(/final/i)
    expect(SYSTEM_PROMPT).toMatch(/error/i)
    expect(SYSTEM_PROMPT).not.toMatch(/building is not available/i)
  })
  it('carries the composition template the renderer needs', () => {
    expect(SYSTEM_PROMPT).toContain('data-composition-id="main"')
    expect(SYSTEM_PROMPT).toContain('window.__timelines')
  })
  it('states the length cap from the shared constant', () => {
    expect(SYSTEM_PROMPT).toContain(`${MAX_VIDEO_SECONDS} seconds`)
  })
  it('explains the style guide and the pre-render checks, and adds no tool', async () => {
    expect(SYSTEM_PROMPT).toMatch(/style guide/i)
    expect(SYSTEM_PROMPT).toMatch(/checked before/i)
    expect(SYSTEM_PROMPT).toMatch(/one fix/i)
    expect(Object.keys(agentTools)).toEqual([
      'show_form',
      'show_choices',
      'show_plan',
      'open_panel',
      'update_settings',
      'record_decision',
      'record_feedback',
      'write_files',
      'render',
      'make_voiceover',
      'make_music',
    ])
  })
  it('explains the edit rules: continue from the current version, complete files, no rebuild, one line', () => {
    expect(SYSTEM_PROMPT).toMatch(/current version/i)
    expect(SYSTEM_PROMPT).toMatch(/complete file/i)
    expect(SYSTEM_PROMPT).toMatch(/from scratch/i)
    expect(SYSTEM_PROMPT).toMatch(/what changed/i)
    expect(SYSTEM_PROMPT).not.toMatch(/changing it is not available/i)
  })
})
