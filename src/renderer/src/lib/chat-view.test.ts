import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import {
  choiceSummary,
  composerView,
  decisionLabel,
  formStatus,
  formSummary,
  groupFields,
  isLiveTail,
  userMessageNote,
} from './chat-view'

type Form = Extract<MessageBlock, { type: 'form' }>
type Choices = Extract<MessageBlock, { type: 'choices' }>

const form: Form = {
  type: 'form',
  id: 'f',
  title: 'What are we making?',
  submitLabel: 'Start planning',
  isSubmitted: true,
  fields: [
    { kind: 'textarea', name: 'brief', label: 'Describe it' },
    {
      kind: 'select',
      name: 'voice',
      label: 'Voice',
      options: [
        { value: 'heart', label: 'Heart (English)' },
        { value: 'adam', label: 'Adam' },
      ],
    },
    { kind: 'select', name: 'style', label: 'Style', options: [{ value: 'a', label: 'A' }] },
    { kind: 'toggle', name: 'captions', label: 'Captions' },
    { kind: 'text', name: 'note', label: 'Note' },
  ],
  values: { brief: 'A teaser', voice: 'heart', captions: true, note: '  ' },
}

describe('formSummary', () => {
  it('lists label and readable value per field, skipping empty ones', () => {
    expect(formSummary(form)).toEqual([
      { label: 'Describe it', value: 'A teaser' },
      { label: 'Voice', value: 'Heart (English)' },
      { label: 'Captions', value: 'On' },
    ])
  })
  it('shows Off for a toggle that was not set and falls back to the raw select value', () => {
    const rows = formSummary({ ...form, values: { voice: 'custom', captions: false } })
    expect(rows).toEqual([
      { label: 'Voice', value: 'custom' },
      { label: 'Captions', value: 'Off' },
    ])
  })
  it('is empty without values', () => {
    expect(formSummary({ ...form, values: undefined })).toEqual([])
  })
})

describe('choiceSummary', () => {
  const choices: Choices = {
    type: 'choices',
    id: 'c',
    prompt: 'Pick',
    allowMultiple: true,
    options: [
      { id: 'a', label: 'Alpha' },
      { id: 'b', label: 'Beta' },
    ],
    selected: ['b', 'a', 'gone'],
  }
  it('names the chosen options in option order', () => {
    expect(choiceSummary(choices)).toBe('Alpha, Beta')
  })
  it('is empty while nothing is chosen', () => {
    expect(choiceSummary({ ...choices, selected: undefined })).toBe('')
  })
})

describe('decisionLabel', () => {
  it('words the two decisions', () => {
    expect(decisionLabel('approved')).toBe('Approved')
    expect(decisionLabel('changes-requested')).toBe('Changes requested')
  })
})

describe('composerView', () => {
  it('sends only a non-empty draft on an idle opened chat', () => {
    expect(composerView('idle', true, 'hi')).toEqual({
      canSend: true,
      isStopShown: false,
      isDisabled: false,
    })
    expect(composerView('idle', true, '  ').canSend).toBe(false)
  })
  it('shows Stop but never locks sending while Claude is working', () => {
    expect(composerView('thinking', true, 'hi')).toEqual({
      canSend: true,
      isStopShown: true,
      isDisabled: false,
    })
  })
  it('is disabled until the chat has opened', () => {
    expect(composerView('idle', false, 'hi').isDisabled).toBe(true)
  })
})

describe('groupFields', () => {
  it('orders free text, pickers, then switches and drops empty groups', () => {
    const keys = groupFields(form.fields).map((g) => [g.key, g.fields.length])
    expect(keys).toEqual([
      ['brief', 2],
      ['options', 2],
      ['switches', 1],
    ])
    expect(groupFields([form.fields[3]!]).map((g) => g.key)).toEqual(['switches'])
  })
})

describe('formStatus', () => {
  it('tells pending, sent and answered in chat apart', () => {
    expect(formStatus({ ...form, isSubmitted: false })).toBe('pending')
    expect(formStatus(form)).toBe('sent')
    expect(formStatus({ ...form, isSubmitted: false, answeredInChat: true })).toBe(
      'answered-in-chat',
    )
  })
})

describe('userMessageNote', () => {
  const user = (id: string): MessageBlock => ({ type: 'text', id, role: 'user', text: id })
  const agent: MessageBlock = { type: 'text', id: 'a', role: 'agent', text: 'a' }
  it('marks a user message still waiting for an answer while Claude works', () => {
    expect(userMessageNote([agent, user('u')], 1, 'thinking')).toBe('Sent')
    expect(userMessageNote([user('u'), agent], 0, 'thinking')).toBeUndefined()
    expect(userMessageNote([user('u')], 0, 'idle')).toBeUndefined()
  })
})

describe('isLiveTail', () => {
  const agent: MessageBlock = { type: 'text', id: 'a', role: 'agent', text: 'a' }
  it('is true while the newest block is streaming content', () => {
    expect(isLiveTail([agent])).toBe(true)
    expect(isLiveTail([{ type: 'thinking', id: 't', text: '' }])).toBe(true)
    expect(isLiveTail([{ type: 'thinking', id: 't', text: '', isDone: true }])).toBe(false)
    expect(isLiveTail([{ type: 'tool', id: 'x', name: 'n', state: 'running' }])).toBe(true)
    expect(isLiveTail([{ type: 'tool', id: 'x', name: 'n', state: 'done' }])).toBe(false)
    expect(isLiveTail([])).toBe(false)
  })
})
