import { describe, expect, it } from 'vitest'
import { addProblem, defaultNameOf, fileNameOf, RIGHTS_LABEL } from './own-voice-form'

describe('own voice form', () => {
  it('asks for the file, then the rights confirmation', () => {
    expect(addProblem({ path: undefined, rights: true })).toMatch(/file/)
    expect(addProblem({ path: '/a/b.wav', rights: false })).toMatch(/right to use/)
    expect(addProblem({ path: '/a/b.wav', rights: true })).toBeUndefined()
  })
  it('shows the file name and suggests a name from it', () => {
    expect(fileNameOf('/Users/me/My Clip.m4a')).toBe('My Clip.m4a')
    expect(fileNameOf('C:\\clips\\voice.wav')).toBe('voice.wav')
    expect(defaultNameOf('/x/My Clip.m4a')).toBe('My Clip')
  })
  it('uses the agreed rights wording', () => {
    expect(RIGHTS_LABEL).toBe('I have the right to use this voice')
  })
})
