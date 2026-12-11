import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DictationInsertionTarget } from './insertion-target'
import { createDictationTranscriptDelivery } from './transcript-delivery'

const notify = { missedText: vi.fn() }
const targetThatLands = (landed: string[]): DictationInsertionTarget => ({
  root: {} as HTMLElement,
  insert: (text) => (landed.push(text), true),
})

afterEach(() => {
  vi.unstubAllGlobals()
  notify.missedText.mockClear()
})

describe('createDictationTranscriptDelivery', () => {
  it('inserts finals in order and reports what landed', async () => {
    const landed: string[] = []
    const deliver = createDictationTranscriptDelivery(notify)
    const target = targetThatLands(landed)
    deliver('hello', target)
    deliver('there', target)
    expect(await deliver.settled()).toBe(true)
    expect(landed).toEqual(['hello', 'there'])
    expect(deliver.landedText()).toBe('hello there')
  })

  it('copies text that could not land and says so once per update', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const deliver = createDictationTranscriptDelivery(notify)
    deliver('lost words', { root: {} as HTMLElement, insert: () => false })
    expect(await deliver.settled()).toBe(false)
    expect(writeText).toHaveBeenCalledWith('lost words')
    expect(notify.missedText).toHaveBeenCalledWith(
      "Dictation couldn't be inserted, so it was copied to the clipboard.",
      false,
    )
  })

  it('without a target the words are copied with the no-field message', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
    const deliver = createDictationTranscriptDelivery(notify)
    deliver('hi', null)
    await deliver.settled()
    expect(notify.missedText).toHaveBeenCalledWith(
      'No text field was focused, so dictation was copied to the clipboard.',
      false,
    )
  })

  it('holds finals for cleanup and lands the cleaned text once', async () => {
    const landed: string[] = []
    const deliver = createDictationTranscriptDelivery(notify, true)
    const target = targetThatLands(landed)
    deliver('um hello', target)
    deliver('world', target)
    expect(deliver.held()).toBe('um hello world')
    deliver.releaseHeld('Hello, world.')
    deliver.releaseHeld('ignored')
    await deliver.settled()
    expect(landed).toEqual(['Hello, world.'])
    expect(deliver.held()).toBeNull()
  })

  it('releases held words as heard when no cleaned text is given', async () => {
    const landed: string[] = []
    const deliver = createDictationTranscriptDelivery(notify, true)
    deliver('as heard', targetThatLands(landed))
    deliver.releaseHeld()
    await deliver.settled()
    expect(landed).toEqual(['as heard'])
  })
})
