import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { agentTools } from '@shared/agent-tools'
import { TOOL_DESCRIPTIONS } from '../agent/tool-descriptions'
import { createGenerationStore } from '../generations/store'
import { createToolHost } from '../agent/tools'
import { createSettingsStore } from '../settings/store'
import { createFakeBrain } from './fake-brain'
import { createPlatformWiring } from './wiring'

async function setup(destination: 'youtube-video' | 'ad' = 'youtube-video') {
  const root = await mkdtemp(join(tmpdir(), 'mw-pt-'))
  const store = createGenerationStore(join(root, 'generations'))
  const settings = createSettingsStore(root)
  const brain = createFakeBrain()
  const wiring = createPlatformWiring({ settings, brain })
  const id = (await store.create({ kind: 'video', destination, title: 'T' })).id
  const host = createToolHost({
    generationId: id,
    store,
    emit: async () => undefined,
    platform: wiring.tools(destination),
  })
  return { host, settings, brain }
}

describe('check_platform_metadata', () => {
  it('lists each issue with its official source', async () => {
    const { host } = await setup()
    const r = await host.call('check_platform_metadata', { title: 'x'.repeat(130) })
    expect(r.ok).toBe(true)
    expect(r.ok && r.message).toContain('130 characters')
    expect(r.ok && r.message).toContain('https://support.google.com/youtube/answer/57407')
  })
  it('says plainly when nothing is wrong, and that only limits were checked', async () => {
    const { host } = await setup()
    const r = await host.call('check_platform_metadata', { title: 'Fine title' })
    expect(r.ok && r.message).toMatch(/no problems/i)
    expect(r.ok && r.message).toMatch(/limits/i)
  })
  it('passes chapters and the video length to the checks', async () => {
    const { host, brain } = await setup()
    await host.call('check_platform_metadata', {
      chapters: [{ time: '00:00', title: 'a' }],
      videoSeconds: 90,
    })
    expect(brain.calls[0]).toMatchObject({ destination: 'youtube-video', videoSeconds: 90 })
  })
  it('asks for something to check', async () => {
    const { host } = await setup()
    const r = await host.call('check_platform_metadata', {})
    expect(r.ok).toBe(false)
  })
  it('is a tool error for a destination without checks', async () => {
    const { host } = await setup('ad')
    const r = await host.call('check_platform_metadata', { title: 'x' })
    expect(r).toEqual({ ok: false, error: 'No checks for this destination.' })
  })
  it('is a tool error when the switch is off, also mid-chat', async () => {
    const { host, settings } = await setup()
    await settings.update((s) => ({ ...s, platforms: { youtube: { enabled: false } } }))
    const r = await host.call('check_platform_metadata', { title: 'x' })
    expect(r).toEqual({ ok: false, error: 'YouTube help is turned off in Settings.' })
  })
  it('is unavailable without wiring', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mw-pt-'))
    const store = createGenerationStore(root)
    const id = (await store.create({ kind: 'video', destination: 'ad', title: 'T' })).id
    const host = createToolHost({ generationId: id, store, emit: async () => undefined })
    expect((await host.call('check_platform_metadata', { title: 'x' })).ok).toBe(false)
  })
  it('has a schema and a description that says it checks limits only', () => {
    expect(agentTools.check_platform_metadata.safeParse({ title: 't' }).success).toBe(true)
    expect(TOOL_DESCRIPTIONS.check_platform_metadata).toMatch(/limits/i)
  })
})
