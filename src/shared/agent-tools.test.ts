import { describe, expect, it } from 'vitest'
import { TOOL_NAMES, agentTools } from './agent-tools'

describe('agentTools', () => {
  it('declares the app tools and nothing like a shell', () => {
    expect([...TOOL_NAMES].sort()).toEqual(
      [
        'open_panel',
        'record_decision',
        'record_feedback',
        'show_choices',
        'ask_questions',
        'show_form',
        'show_plan',
        'render',
        'make_voiceover',
        'make_music',
        'search_web',
        'fetch_page',
        'check_platform_metadata',
        'ask_brand_basics',
        'apply_brand',
        'analyze_logo',
        'read_site_brand',
        'propose_kit',
        'audit_logo',
        'propose_logo',
        'use_font',
        'suggest_palette',
        'tint_scale',
        'note_design',
        'list_attachments',
        'use_attachment',
        'update_settings',
        'write_files',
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
  it('write_files needs at least one file with a relative-looking path and text', () => {
    expect(agentTools.write_files.safeParse({ files: [] }).success).toBe(false)
    expect(
      agentTools.write_files.safeParse({ files: [{ path: 'index.html', content: '<p/>' }] })
        .success,
    ).toBe(true)
  })
  it('render takes no input', () => {
    expect(agentTools.render.safeParse({}).success).toBe(true)
  })
  it('make_voiceover needs a script and make_music a sensible length', () => {
    expect(agentTools.make_voiceover.safeParse({ script: '  ' }).success).toBe(false)
    expect(agentTools.make_voiceover.safeParse({ script: 'Hi.' }).success).toBe(true)
    expect(
      agentTools.make_voiceover.safeParse({
        lines: [{ text: "Here's the thing.", delivery: 'warm', pause: 'beat' }],
      }).success,
    ).toBe(true)
    expect(
      agentTools.make_voiceover.safeParse({ lines: [{ text: 'Hi.', delivery: 'shouting' }] })
        .success,
    ).toBe(false)
    expect(agentTools.make_music.safeParse({ seconds: 1 }).success).toBe(false)
    expect(agentTools.make_music.parse({ seconds: 30 }).mood).toBe('calm')
    expect(agentTools.make_music.safeParse({ seconds: 30, mood: 'loud' }).success).toBe(false)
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

describe('harness tools (spec 024)', () => {
  it('ask_brand_basics takes only valid hex defaults', () => {
    expect(
      agentTools.ask_brand_basics.safeParse({ defaults: { primary: '#112233', bodyFont: 'Inter' } })
        .success,
    ).toBe(true)
    expect(agentTools.ask_brand_basics.safeParse({ defaults: { primary: 'blue' } }).success).toBe(
      false,
    )
    expect(agentTools.ask_brand_basics.safeParse({}).success).toBe(true)
  })
  it('a generation sees read_site_brand and apply_brand but not the kit session tools', async () => {
    const { toolsForScope } = await import('./agent-tools')
    const gen = toolsForScope('generation')
    expect(gen).toContain('read_site_brand')
    expect(gen).toContain('apply_brand')
    expect(gen).not.toContain('propose_kit')
    expect(toolsForScope('brand-kit')).not.toContain('apply_brand')
  })
})
