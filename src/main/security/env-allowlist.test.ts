import { describe, expect, it } from 'vitest'
import { pickEnv } from './env-allowlist'

describe('pickEnv', () => {
  it('keeps the allowlist and drops secrets', () => {
    const env = pickEnv({ PATH: '/bin', HOME: '/h', GITHUB_TOKEN: 'x', AWS_SECRET_ACCESS_KEY: 'y' })
    expect(env).toEqual({ PATH: '/bin', HOME: '/h' })
  })
  it('keeps extra names on request', () => {
    expect(pickEnv({ PATH: '/b', HTTPS_PROXY: 'p' }, ['HTTPS_PROXY'])).toEqual({
      PATH: '/b',
      HTTPS_PROXY: 'p',
    })
  })
})
