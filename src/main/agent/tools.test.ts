import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createToolHost } from './tools'

let store: GenerationStore
let id: string
let blocks: MessageBlock[]
let host: ReturnType<typeof createToolHost>

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-tools-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  blocks = []
  host = createToolHost({ generationId: id, store, emit: async (b) => void blocks.push(b) })
})

describe('tool host: style', () => {
  it('update_settings accepts a known style id and clearing it, and rejects an unknown id', async () => {
    expect((await host.call('update_settings', { patch: { style: 'clean-motion' } })).ok).toBe(true)
    expect((await store.readSettings(id)).style).toBe('clean-motion')
    expect((await host.call('update_settings', { patch: { style: null } })).ok).toBe(true)
    const bad = await host.call('update_settings', { patch: { style: 'made-up' } })
    expect(bad).toMatchObject({
      ok: false,
      error: expect.stringMatching(/unknown style.*clean-motion/i),
    })
    expect((await store.readSettings(id)).style).toBeNull()
  })
})

describe('tool host', () => {
  it('show_form emits a form block', async () => {
    const r = await host.call('show_form', {
      title: 'Tone',
      fields: [{ kind: 'text', name: 'tone', label: 'Tone' }],
    })
    expect(r.ok).toBe(true)
    expect(blocks[0]).toMatchObject({
      type: 'form',
      title: 'Tone',
      isSubmitted: false,
      submitLabel: 'Send',
    })
  })

  it('show_choices and show_plan and open_panel emit blocks', async () => {
    await host.call('show_choices', {
      prompt: 'Pick',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
    })
    await host.call('show_plan', { title: 'Plan', summary: 's', steps: [{ title: 'Intro' }] })
    await host.call('open_panel', { panel: 'voices' })
    expect(blocks.map((b) => b.type)).toEqual(['choices', 'plan', 'navigation'])
  })

  it('update_settings changes editable fields and saves them', async () => {
    const r = await host.call('update_settings', {
      patch: { description: 'Launch teaser', voice: 'sample:arlo' },
    })
    expect(r.ok).toBe(true)
    expect(await store.readSettings(id)).toMatchObject({
      description: 'Launch teaser',
      voice: 'sample:arlo',
    })
  })

  it('update_settings rejects kind and destination with a clear message and changes nothing', async () => {
    for (const patch of [
      { kind: 'pdf' },
      { destination: 'ad' },
      { kind: 'pdf', description: 'x' },
    ]) {
      const r = await host.call('update_settings', { patch })
      expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/locked/i) })
    }
    expect(await store.readSettings(id)).toMatchObject({
      kind: 'video',
      destination: 'youtube-short',
      description: '',
    })
  })

  it('record_decision and record_feedback write the state files', async () => {
    await host.call('record_decision', { text: 'Calm tone' })
    await host.call('record_feedback', { text: 'Too fast' })
    expect(await store.readDecisions(id)).toEqual(['Calm tone'])
    expect(await store.readFeedback(id)).toEqual(['Too fast'])
  })

  it('routes write_files and render to the build session, and refuses without one', async () => {
    expect(await host.call('render', {})).toMatchObject({ ok: false })
    const calls: string[] = []
    const built = createToolHost({
      generationId: id,
      store,
      emit: async () => undefined,
      build: { call: async (n) => (calls.push(n), { ok: true as const, message: 'built' }) },
    })
    expect(await built.call('render', {})).toEqual({ ok: true, message: 'built' })
    await built.call('write_files', { files: [{ path: 'index.html', content: 'x' }] })
    expect(calls).toEqual(['render', 'write_files'])
    expect((await built.call('write_files', { files: [] })).ok).toBe(false)
  })

  it('rejects invalid input and unknown tools, including shell-like names', async () => {
    expect((await host.call('show_choices', { prompt: 'x', options: [] })).ok).toBe(false)
    for (const name of ['bash', 'run_command', 'write_file', 'nope'])
      expect(await host.call(name, {})).toMatchObject({
        ok: false,
        error: expect.stringMatching(/unknown tool/i),
      })
    expect(blocks).toHaveLength(0)
  })
})
