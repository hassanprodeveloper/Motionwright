import { describe, expect, it } from 'vitest'
import { ipcContract } from './contract'

describe('ipcContract', () => {
  it('rejects an empty ping message', () => {
    expect(ipcContract['app:ping'].input.safeParse({ message: '' }).success).toBe(false)
  })

  it('accepts a valid ping message', () => {
    expect(ipcContract['app:ping'].input.parse({ message: 'hi' })).toEqual({ message: 'hi' })
  })

  it('names every channel as <domain>:<action>', () => {
    for (const channel of Object.keys(ipcContract)) expect(channel).toMatch(/^[a-z]+:[a-zA-Z]+$/)
  })
})
