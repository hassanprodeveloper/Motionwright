import { describe, expect, it } from 'vitest'
import { secretReason } from './secrets'

describe('secretReason (spec 055 AC-7)', () => {
  it.each([
    'my key is sk- ant-api03- abcdefghijklmnop1234',
    'the pass is hunter2hunter',
    'my key is sk-ant-api03-abcdefghijklmnop1234',
    'token ghp_abcdefghijklmnopqrstuvwx1234',
    'AKIAABCDEFGHIJKLMNOP',
    'password: hunter2hunter',
    'api key = abcd1234efgh',
    '-----BEGIN RSA PRIVATE KEY-----',
    'Authorization Bearer abcdefghijklmnopqrstuvwxyz',
    'eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.SflKxwRJSMeKKF2Q',
  ])('refuses %s', (t) => expect(secretReason(t)).toMatch(/nothing was saved/))

  it('refuses a card number, with or without spaces', () => {
    expect(secretReason('card 4242 4242 4242 4242')).toMatch(/card/)
    expect(secretReason('4111111111111111')).toMatch(/card/)
  })

  it.each([
    'Makes calm finance explainers for YouTube with a British voice',
    'Prefers 9:16 videos, about 30 seconds',
    'Channel started in 2019, 120000 subscribers',
    'Never use red in thumbnails. The token of appreciation is a thank-you slide.',
  ])('allows %s', (t) => expect(secretReason(t)).toBeUndefined())
})
