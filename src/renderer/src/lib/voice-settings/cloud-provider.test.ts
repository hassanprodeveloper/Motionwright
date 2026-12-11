import { describe, expect, it } from 'vitest'
import { sameEndpoint } from './cloud-provider'

describe('sameEndpoint', () => {
  it('ignores case, spaces and trailing slashes', () => {
    expect(sameEndpoint('https://API.groq.com/openai/v1/', ' https://api.groq.com/openai/v1')).toBe(
      true,
    )
  })
  it('tells different endpoints apart', () => {
    expect(sameEndpoint('https://a.com/v1', 'https://b.com/v1')).toBe(false)
  })
})
