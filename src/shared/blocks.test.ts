import { describe, expect, it } from 'vitest'
import { MessageBlock, UserMessage } from './blocks'

describe('MessageBlock', () => {
  it('accepts each block type', () => {
    const blocks = [
      { type: 'text', id: 'a', role: 'agent', text: 'Hi' },
      {
        type: 'form',
        id: 'f',
        title: 'Settings',
        submitLabel: 'Send',
        isSubmitted: false,
        fields: [
          { kind: 'text', name: 'topic', label: 'Topic' },
          { kind: 'toggle', name: 'music', label: 'Music' },
        ],
      },
      {
        type: 'choices',
        id: 'c',
        prompt: 'Pick',
        allowMultiple: false,
        options: [{ id: '1', label: 'One' }],
      },
      { type: 'navigation', id: 'n', label: 'Open voices', target: 'voices' },
      { type: 'plan', id: 'p', title: 'Plan', summary: 's', steps: [{ title: 'Intro' }] },
      { type: 'error', id: 'e', message: 'Oops', canRetry: true },
    ]
    for (const b of blocks) expect(MessageBlock.safeParse(b).success).toBe(true)
  })
  it('rejects unknown types and missing ids', () => {
    expect(MessageBlock.safeParse({ type: 'script', id: 'x' }).success).toBe(false)
    expect(MessageBlock.safeParse({ type: 'text', role: 'agent', text: 'x' }).success).toBe(false)
  })
  it('rejects a select field without options', () => {
    const form = {
      type: 'form',
      id: 'f',
      title: 't',
      submitLabel: 's',
      isSubmitted: false,
      fields: [{ kind: 'select', name: 'v', label: 'Voice' }],
    }
    expect(MessageBlock.safeParse(form).success).toBe(false)
  })
})

describe('UserMessage', () => {
  it('accepts text, form, choice and plan decision messages', () => {
    for (const m of [
      { kind: 'text', text: 'hello' },
      { kind: 'form', formId: 'f', values: { topic: 'x', music: true } },
      { kind: 'choice', choicesId: 'c', selected: ['1'] },
      { kind: 'plan-decision', planId: 'p', decision: 'approved' },
    ])
      expect(UserMessage.safeParse(m).success).toBe(true)
  })
  it('rejects empty text', () => {
    expect(UserMessage.safeParse({ kind: 'text', text: '  ' }).success).toBe(false)
  })
})

describe('optional form fields (spec 024)', () => {
  it('parses a prefilled, superseded form and still parses an old one', () => {
    const base = {
      type: 'form',
      id: 'f',
      title: 'T',
      submitLabel: 'Go',
      isSubmitted: false,
    }
    expect(
      MessageBlock.safeParse({
        ...base,
        note: 'From the site',
        superseded: true,
        fields: [{ kind: 'text', name: 'a', label: 'A', defaultValue: '#112233' }],
      }).success,
    ).toBe(true)
    expect(
      MessageBlock.safeParse({ ...base, fields: [{ kind: 'text', name: 'a', label: 'A' }] })
        .success,
    ).toBe(true)
  })
})
