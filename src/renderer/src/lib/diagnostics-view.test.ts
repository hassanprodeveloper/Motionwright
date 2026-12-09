import { describe, expect, it } from 'vitest'
import { diagnosticsMessage } from './diagnostics-view'

describe('diagnosticsMessage', () => {
  it('says what is copied before anything is', () => {
    expect(diagnosticsMessage(undefined)).toMatch(
      /leaves out your files, titles, prompts and chats/,
    )
  })
  it('asks the user to read the text after a successful copy', () => {
    expect(diagnosticsMessage({ text: 'x', copied: true })).toMatch(/^Copied\./)
  })
  it('falls back to manual copy when the clipboard fails', () => {
    expect(diagnosticsMessage({ text: 'x', copied: false })).toMatch(/copy it yourself/)
  })
})
