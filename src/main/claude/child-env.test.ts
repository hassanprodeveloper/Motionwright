import { describe, expect, it } from 'vitest'
import { childEnv } from './probe'

describe('childEnv allowlist (security review L3)', () => {
  it('keeps what the CLI needs and drops tokens and API keys', () => {
    const env = childEnv({
      PATH: '/bin',
      HOME: '/h',
      CLAUDE_CONFIG_DIR: '/c',
      HTTPS_PROXY: 'http://p',
      ANTHROPIC_API_KEY: 'k',
      ANTHROPIC_AUTH_TOKEN: 't',
      GITHUB_TOKEN: 'g',
      NPM_TOKEN: 'n',
      AWS_SECRET_ACCESS_KEY: 'a',
    })
    expect(env).toEqual({
      PATH: '/bin',
      HOME: '/h',
      CLAUDE_CONFIG_DIR: '/c',
      HTTPS_PROXY: 'http://p',
    })
  })
})
