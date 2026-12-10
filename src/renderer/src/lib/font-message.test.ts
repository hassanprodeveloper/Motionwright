import { describe, expect, it } from 'vitest'
import { fontsAddedMessage } from './font-message'

describe('fontsAddedMessage', () => {
  it('names the family and asks nothing the agent cannot answer', () => {
    expect(fontsAddedMessage(['Inter'])).toBe('I added my font Inter. Please use it in the kit.')
  })
  it('lists several families', () => {
    expect(fontsAddedMessage(['Inter', 'Lora'])).toBe(
      'I added my fonts Inter and Lora. Please use them in the kit.',
    )
  })
})
