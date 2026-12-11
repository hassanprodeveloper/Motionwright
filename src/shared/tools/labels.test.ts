import { describe, expect, it } from 'vitest'
import { toolDetail, toolLabel } from './labels'

const packLabels = {
  video_render_draft: 'Rendering a draft',
  research_search_web: 'Searching the web',
}

describe('spec 048 tool labels', () => {
  it('AC-34 strips the MCP prefix and uses the pack label', () => {
    expect(toolLabel('mcp__motionwright__video_render_draft', {}, packLabels)).toBe(
      'Rendering a draft',
    )
    expect(toolLabel('video_render_draft', undefined, packLabels)).toBe('Rendering a draft')
  })

  it('AC-34 labels the discovery tools and a tools_run call as the tool it runs', () => {
    expect(toolLabel('tools_find')).toBe('Finding tools')
    expect(toolLabel('mcp__motionwright__tools_load')).toBe('Loading tools')
    expect(toolLabel('tools_run', { name: 'video_render_draft', input: {} }, packLabels)).toBe(
      'Rendering a draft',
    )
    expect(toolLabel('tools_run', { nope: 1 })).toBe('Running a tool')
  })

  it('AC-34 an unknown tool becomes plain words', () => {
    expect(toolLabel('image_design_export')).toBe('Image design export')
  })

  it('AC-34 detail is one short line: query, address or file count; tools_run reads the inner input', () => {
    expect(toolDetail('research_search_web', { query: 'kine app' })).toBe('kine app')
    expect(toolDetail('research_fetch_page', { url: 'https://a.b/c' })).toBe('https://a.b/c')
    expect(toolDetail('video_write_files', { files: [{}, {}] })).toBe('2 files')
    expect(toolDetail('tools_find', { query: 'q'.repeat(300) })?.length).toBe(160)
    expect(toolDetail('tools_run', { name: 'research_search_web', input: { query: 'x y' } })).toBe(
      'x y',
    )
    expect(toolDetail('tools_load', { names: ['a_b', 'c_d'] })).toBe('a_b, c_d')
    expect(toolDetail('video_create', { text: 'secret script' })).toBeUndefined()
  })
})
