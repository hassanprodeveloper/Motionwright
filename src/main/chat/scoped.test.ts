import { describe, expect, it } from 'vitest'
import { scopedChat } from './scoped'
import type { ChatService } from './types'

const calls: string[] = []
const fake = (
  name: string,
): Pick<
  ChatService,
  'open' | 'history' | 'send' | 'retry' | 'cancel' | 'cancelQueued' | 'isBusy'
> => ({
  cancelQueued: (id, q) => void calls.push(`${name}.cancelQueued.${id}.${q}`),
  open: (id) => (calls.push(`${name}.open.${id}`), Promise.resolve([])),
  history: () => Promise.resolve([]),
  send: (id) => (calls.push(`${name}.send.${id}`), Promise.resolve()),
  retry: (id) => (calls.push(`${name}.retry.${id}`), Promise.resolve()),
  cancel: (id) => void calls.push(`${name}.cancel.${id}`),
  isBusy: (id) => name === 'brand' && id === 'busy',
})
const generation = {
  ...fake('gen'),
  retryRender: () => Promise.resolve(),
  refreshVoiceover: () => Promise.resolve({ state: 'skipped' as const, reason: 'x' }),
  cancelVoiceover: () => false,
  rollback: () => Promise.resolve([]),
} as ChatService
const chat = scopedChat(generation, fake('brand'), (id) => Promise.resolve(id.startsWith('b')))

describe('scopedChat', () => {
  it('sends a brand session id to the brand chat and any other id to the generation chat', async () => {
    calls.length = 0
    await chat.open('b1')
    await chat.open('g1')
    await chat.send('b1', { kind: 'text', text: 'x' })
    await chat.send('g1', { kind: 'text', text: 'x' })
    await chat.retry('b1')
    await chat.retry('g1')
    expect(calls).toEqual([
      'brand.open.b1',
      'gen.open.g1',
      'brand.send.b1',
      'gen.send.g1',
      'brand.retry.b1',
      'gen.retry.g1',
    ])
  })
  it('cancel reaches both because a cancel for an idle chat does nothing', () => {
    calls.length = 0
    chat.cancel('b1')
    expect(calls).toEqual(['gen.cancel.b1', 'brand.cancel.b1'])
  })
  it('is busy when either side is', () => {
    expect(chat.isBusy('busy')).toBe(true)
    expect(chat.isBusy('other')).toBe(false)
  })
})
