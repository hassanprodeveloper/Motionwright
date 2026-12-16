import { describe, expect, it } from 'vitest'
import { PackManifest, ToolManifest } from '@shared/tools/manifest'
import { pack } from './index'

describe('AC-26 jobs pack manifest, tools and skill', () => {
  it('has a valid pack manifest in the free tier', () => {
    expect(PackManifest.parse(pack.manifest)).toEqual(pack.manifest)
    expect(pack.manifest).toMatchObject({ id: 'jobs', tier: 'free' })
  })

  it('ships jobs_status (core) and the on-demand cancel, pause, continue and stop tools with valid manifests', () => {
    const byName = new Map(pack.tools.map((t) => [t.manifest.name, t]))
    expect([...byName.keys()].sort()).toEqual([
      'jobs_cancel',
      'jobs_continue_session',
      'jobs_pause_session',
      'jobs_status',
      'jobs_stop_session',
      'jobs_update',
    ])
    for (const t of pack.tools) {
      expect(ToolManifest.parse(t.manifest)).toEqual(t.manifest)
      expect(t.manifest.pack).toBe('jobs')
      expect(t.manifest.risk).toBe('local')
      expect(t.manifest.async).toBe(false)
      expect(t.manifest.label.length).toBeGreaterThanOrEqual(3)
    }
    expect(byName.get('jobs_status')?.manifest.core).toBe(true)
    expect(byName.get('jobs_cancel')?.manifest.core).toBe(false)
  })

  it('validates tool input with Zod (job ids are uuids)', () => {
    const cancel = pack.tools.find((t) => t.manifest.name === 'jobs_cancel')
    expect(cancel?.input.safeParse({ jobId: 'nope' }).success).toBe(false)
    const status = pack.tools.find((t) => t.manifest.name === 'jobs_status')
    expect(status?.input.safeParse({}).success).toBe(true)
  })

  it('has a skill that tells the agent not to poll and names both tools', () => {
    expect(pack.skill).toMatch(/background-result/)
    expect(pack.skill).toMatch(/poll/i)
    expect(pack.skill).toContain('jobs_status')
    expect(pack.skill).toContain('jobs_cancel')
  })

  it('runs no jobs itself', () => {
    expect(pack.runners ?? []).toEqual([])
  })
})
