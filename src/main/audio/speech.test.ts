import { describe, expect, it } from 'vitest'
import { runTranscriberContract, runVoiceContract } from './contract-speech'
import { createFakeTranscriber, createFakeVoice } from './fake-speech'
import { splitSentences } from './sentences'

runVoiceContract('FakeVoice', createFakeVoice)
runTranscriberContract('FakeTranscriber', createFakeTranscriber)

describe('splitSentences', () => {
  it('splits after . ! and ? and ignores blank text', () => {
    expect(splitSentences('One. Two! Three? Four')).toEqual(['One.', 'Two!', 'Three?', 'Four'])
    expect(splitSentences('  ')).toEqual([])
  })
})
