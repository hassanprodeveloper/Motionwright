import { describe, expect, it } from 'vitest'
import { TOOL_NAMES, agentTools } from './agent-tools'

describe('agentTools', () => {
  it('declares the slice 3 tools and nothing like a shell', () => {
    expect([...TOOL_NAMES].sort()).toEqual(
      [
        'open_panel',
        'record_decision',
        'record_feedback',
        'show_choices',
        'show_form',
        'show_plan',
        'update_settings',
      ].sort(),
    )
    for (const n of TOOL_NAMES) expect(n).not.toMatch(/shell|bash|exec|command/)
  })
  it('update_settings cannot even express kind or destination', () => {
    expect(agentTools.update_settings.safeParse({ patch: { kind: 'pdf' } }).success).toBe(false)
    expect(agentTools.update_settings.safeParse({ patch: { destination: 'ad' } }).success).toBe(
      false,
    )
    expect(agentTools.update_settings.safeParse({ patch: { description: 'x' } }).success).toBe(true)
  })
  it('requires at least two options for choices and a step for plans', () => {
    expect(
      agentTools.show_choices.safeParse({ prompt: 'p', options: [{ id: '1', label: 'a' }] })
        .success,
    ).toBe(false)
    expect(agentTools.show_plan.safeParse({ title: 't', summary: 's', steps: [] }).success).toBe(
      false,
    )
  })
})
