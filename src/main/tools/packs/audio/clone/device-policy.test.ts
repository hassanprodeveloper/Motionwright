import { describe, expect, it } from 'vitest'
import { devicePolicy } from './device-policy'

describe('devicePolicy', () => {
  it('allows mps only on Apple silicon, with the CPU fallback for missing operators', () => {
    expect(devicePolicy('darwin', 'arm64')).toEqual({
      allowMps: true,
      env: { PYTORCH_ENABLE_MPS_FALLBACK: '1' },
    })
  })
  it('never allows mps on an Intel Mac, Windows or Linux', () => {
    for (const [p, a] of [
      ['darwin', 'x64'],
      ['win32', 'x64'],
      ['linux', 'x64'],
    ] as const)
      expect(devicePolicy(p, a)).toEqual({ allowMps: false, env: {} })
  })
  it('keeps an explicit device override and does not allow mps unless asked for', () => {
    expect(devicePolicy('darwin', 'x64', 'cpu')).toEqual({
      device: 'cpu',
      allowMps: false,
      env: {},
    })
    expect(devicePolicy('darwin', 'arm64', 'mps')).toMatchObject({ device: 'mps', allowMps: true })
  })
})
