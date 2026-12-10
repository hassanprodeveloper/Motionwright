import { describe, expect, it } from 'vitest'
import { runTranscriberContract } from './contract-speech'
import { createFakeTranscriber } from './fake-speech'
import { splitSentences } from './sentences'

runTranscriberContract('FakeTranscriber', createFakeTranscriber)

describe('splitSentences', () => {
  it('splits after . ! and ? and ignores blank text', () => {
    expect(splitSentences('One. Two! Three? Four')).toEqual(['One.', 'Two!', 'Three?', 'Four'])
    expect(splitSentences('  ')).toEqual([])
  })
})
