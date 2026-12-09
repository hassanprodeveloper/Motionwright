import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { presetOf } from '@shared/presets'
import type { DestinationPreset } from '@shared/presets/schema'
import { createFakeAgent } from '../agent/fake'
import { startForm } from '../chat/start-form'
import { createChatService } from '../chat/service'
import type { ChatService } from '../chat/types'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { briefFromAnswers, questionFields } from './questions'

const fieldsOf = (form: MessageBlock) => {
  if (form.type !== 'form') throw new Error('not a form')
  return form.fields
}

describe('questionFields', () => {
  it('turns questions into prefixed form fields of the matching kind', () => {
    const fields = questionFields(presetOf('linkedin-document'), vi.fn())
    expect(fields.map((f) => [f.name, f.kind])).toEqual([
      ['q_audience', 'text'],
      ['q_pages', 'text'],
      ['q_cover', 'toggle'],
      ['q_cta', 'text'],
    ])
  })
  it('gives no fields for a preset without questions', () => {
    expect(questionFields(presetOf('poster'), vi.fn())).toEqual([])
  })
  it('ignores a duplicate or malformed id and logs the reason', () => {
    const warn = vi.fn()
    const base = presetOf('youtube-short')
    const preset: DestinationPreset = {
      ...base,
      questions: [
        { id: 'hook', label: 'Hook', kind: 'text' },
        { id: 'hook', label: 'Again', kind: 'text' },
        { id: 'bad id!', label: 'Bad', kind: 'text' },
      ],
    }
    expect(questionFields(preset, warn).map((f) => f.name)).toEqual(['q_hook'])
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[0]?.[0]).toMatch(/hook.*duplicate/i)
    expect(warn.mock.calls[1]?.[0]).toMatch(/bad id!.*not a valid/i)
  })
})

describe('startForm with a preset', () => {
  it('appends the destination questions after the common fields', () => {
    const names = fieldsOf(startForm(undefined, [], 'video', presetOf('youtube-short'))).map(
      (f) => f.name,
    )
    expect(names.slice(0, 2)).toEqual(['description', 'style'])
    expect(names.slice(-2)).toEqual(['q_hook', 'q_loop'])
  })
  it('is unchanged without a preset', () => {
    expect(fieldsOf(startForm()).some((f) => f.name.startsWith('q_'))).toBe(false)
  })
})

describe('briefFromAnswers', () => {
  it('lists filled answers and switched-on toggles only', () => {
    const text = briefFromAnswers(presetOf('linkedin-document'), {
      q_audience: 'Founders',
      q_pages: '',
      q_cover: true,
      q_cta: '  Book a call ',
      other: 'x',
    })
    expect(text).toContain('- Who is it for: Founders')
    expect(text).toContain('- Add a cover page: yes')
    expect(text).toContain('- Call to action: Book a call')
    expect(text).not.toContain('Number of pages')
    expect(text).not.toContain('other')
  })
  it('is empty when nothing was answered', () => {
    expect(briefFromAnswers(presetOf('youtube-short'), { q_loop: false })).toBe('')
  })
})

describe('start form answers in a chat (FakeAgent)', () => {
  let generations: GenerationStore
  let chat: ChatService
  let id: string
  beforeEach(async () => {
    generations = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-q-')), 'g'))
    id = (
      await generations.create({
        kind: 'pdf',
        destination: 'linkedin-document',
        title: 'T',
      })
    ).id
    chat = createChatService({
      store: generations,
      agent: createFakeAgent([{ say: 'Thanks' }]),
      isReady: async () => true,
      emit: () => undefined,
      versions: createVersionStore(generations.folder),
      queue: createRenderQueue(createFakeRenderer(() => [])),
    })
  })

  it('shows the questions, records answers in brief.md and leaves locked fields alone', async () => {
    const opened = await chat.open(id)
    const form = opened.find((b) => b.type === 'form')
    if (form?.type !== 'form') throw new Error('no form')
    expect(form.fields.map((f) => f.name)).toContain('q_audience')
    await chat.send(id, {
      kind: 'form',
      formId: form.id,
      values: { description: 'Report', style: '', q_audience: 'CFOs', q_cover: true },
    })
    const brief = await generations.readBrief(id)
    expect(brief).toContain('- Who is it for: CFOs')
    expect(brief).toContain('- Add a cover page: yes')
    expect(await generations.readSettings(id)).toMatchObject({
      kind: 'pdf',
      destination: 'linkedin-document',
      description: 'Report',
    })
  })
})
