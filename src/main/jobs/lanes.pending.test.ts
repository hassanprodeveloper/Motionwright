import { describe, expect, it } from 'vitest'
import { LaneLimits } from '@shared/jobs'
import { laneLimits, readDeviceInfo } from './lanes'
import type { DeviceInfo } from './lanes'

const GB = 1024 ** 3
const device = (cpus: number, totalGb: number, freeGb: number): DeviceInfo => ({
  cpus,
  totalMemBytes: totalGb * GB,
  freeMemBytes: freeGb * GB,
})

describe('AC-6 laneLimits sizes lanes to the machine', () => {
  it('keeps render at 1 on every machine', () => {
    for (const d of [device(2, 4, 1), device(8, 16, 6), device(64, 256, 200)])
      expect(laneLimits(d).render).toBe(1)
  })

  it('low-end: 4 cpus, 8 GB, 1.5 GB free → one worker per lane, model 2', () => {
    expect(laneLimits(device(4, 8, 1.5))).toEqual({ render: 1, still: 1, audio: 1, model: 2 })
  })

  it('mid: 8 cpus, 16 GB, 6 GB free → still 2, audio 2', () => {
    expect(laneLimits(device(8, 16, 6))).toEqual({ render: 1, still: 2, audio: 2, model: 2 })
  })

  it('high-end: 16 cpus, 64 GB, 24 GB free → still 3, audio 2', () => {
    expect(laneLimits(device(16, 64, 24))).toEqual({ render: 1, still: 3, audio: 2, model: 2 })
  })

  it('drops light lanes to 1 when free memory is under 2 GB, even on a big machine', () => {
    const l = laneLimits(device(32, 64, 1))
    expect([l.still, l.audio]).toEqual([1, 1])
  })

  it('drops light lanes to 1 when total memory is under 8 GB', () => {
    const l = laneLimits(device(16, 6, 4))
    expect([l.still, l.audio]).toEqual([1, 1])
  })

  it('never returns 0 workers and always fits the LaneLimits schema', () => {
    for (const d of [device(1, 2, 0.1), device(128, 1024, 900)]) {
      const l = laneLimits(d)
      expect(LaneLimits.parse(l)).toEqual(l)
      expect(Math.min(...Object.values(l))).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('AC-23 readDeviceInfo reads this machine', () => {
  it('returns positive cpu and memory numbers with free ≤ total', () => {
    const d = readDeviceInfo()
    expect(d.cpus).toBeGreaterThanOrEqual(1)
    expect(d.totalMemBytes).toBeGreaterThan(0)
    expect(d.freeMemBytes).toBeGreaterThan(0)
    expect(d.freeMemBytes).toBeLessThanOrEqual(d.totalMemBytes)
  })
})
