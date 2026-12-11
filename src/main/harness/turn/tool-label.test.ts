import { describe, expect, it } from 'vitest'
import { toolDetail, toolLabel } from '@shared/tools/labels'
import type { ToolManifest } from '@shared/tools/manifest'
import { createToolLabeler } from './tool-label'

const manifest = { name: 'video_render', label: 'Rendering the video' } as ToolManifest
const labeler = () => createToolLabeler(() => [manifest])

describe('tool label adapter', () => {
  it('AC-18 builds the label map from manifests and delegates to W2 toolLabel/toolDetail', () => {
    const name = 'mcp__motionwright__video_render'
    const input = { title: 'Launch' }
    const map = { video_render: 'Rendering the video' }
    const detail = toolDetail(name, input)
    expect(labeler()(name, input)).toEqual({
      label: toolLabel(name, input, map),
      ...(detail === undefined ? {} : { detail }),
    })
  })

  it('AC-18 labels tools_run as the tool it runs (from W2, with the manifest map)', () => {
    const out = labeler()('mcp__motionwright__tools_run', { name: 'video_render', input: {} })
    expect(out.label).toBe('Rendering the video')
  })
})
