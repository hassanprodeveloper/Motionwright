import { describe, expect, it } from 'vitest'
import { POST_RATE, PostError, buildPostArgs, deliverySpeed, postProcessLine } from './post'

describe('deliverySpeed', () => {
  it('maps every delivery into 0.95 to 1.1 and neutral to no change', () => {
    expect(deliverySpeed(undefined)).toBe(1)
    expect(deliverySpeed('neutral')).toBe(1)
    for (const d of ['warm', 'upbeat', 'calm', 'emphatic', 'soft'] as const) {
      expect(deliverySpeed(d)).toBeGreaterThanOrEqual(0.95)
      expect(deliverySpeed(d)).toBeLessThanOrEqual(1.1)
    }
    expect(deliverySpeed('upbeat')).toBeGreaterThan(1)
    expect(deliverySpeed('calm')).toBeLessThan(1)
  })
})

describe('buildPostArgs', () => {
  const args = buildPostArgs({ input: 'in.wav', output: 'out.wav', speed: 1 })
  const filter = args[args.indexOf('-af') + 1] ?? ''

  it('trims both ends, filters rumble, and fixes the sample rate and channels', () => {
    expect(args.slice(0, 5)).toEqual(['-y', '-hide_banner', '-loglevel', 'error', '-i'])
    expect(filter).toContain('silenceremove')
    expect(filter.match(/areverse/g)).toHaveLength(2)
    expect(filter).toContain('highpass=f=80')
    expect(args).toContain(String(POST_RATE))
    expect(args[args.indexOf('-ac') + 1]).toBe('1')
    expect(args.at(-1)).toBe('out.wav')
  })

  it('never normalises loudness per line', () => {
    expect(filter).not.toContain('loudnorm')
  })

  it('adds tempo only when the speed differs from 1, and stays in range', () => {
    expect(filter).not.toContain('atempo')
    const fast = buildPostArgs({ input: 'a', output: 'b', speed: 1.07 })
    expect(fast[fast.indexOf('-af') + 1]).toContain('atempo=1.07')
    const wild = buildPostArgs({ input: 'a', output: 'b', speed: 2 })
    expect(wild[wild.indexOf('-af') + 1]).toContain('atempo=1.1')
  })

  it('adds the whole-narration pace after the delivery tempo, within what atempo accepts', () => {
    const f = (pace: number) => {
      const a = buildPostArgs({ input: 'a', output: 'b', speed: 1.07, pace })
      return a[a.indexOf('-af') + 1] ?? ''
    }
    expect(f(1)).toBe(filter.replace('highpass=f=80', 'highpass=f=80,atempo=1.07'))
    expect(f(1.2).endsWith('atempo=1.07,atempo=1.2')).toBe(true)
    expect(f(5).endsWith('atempo=2')).toBe(true)
    expect(f(0.1).endsWith('atempo=0.5')).toBe(true)
  })
})

describe('postProcessLine', () => {
  it('runs ffmpeg with the built arguments', async () => {
    const calls: [string, string[]][] = []
    await postProcessLine({
      ffmpeg: '/tools/ffmpeg',
      run: async (f, a) => void calls.push([f, a]),
      input: 'in.wav',
      output: 'out.wav',
      delivery: 'upbeat',
    })
    expect(calls[0]?.[0]).toBe('/tools/ffmpeg')
    expect(calls[0]?.[1].join(' ')).toContain('atempo=1.07')
  })

  it('reports a missing ffmpeg as a typed error', async () => {
    const error = await postProcessLine({
      ffmpeg: undefined,
      run: async () => undefined,
      input: 'a',
      output: 'b',
    }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(PostError)
    expect(error).toMatchObject({ code: 'FfmpegMissing' })
  })

  it('wraps an ffmpeg failure', async () => {
    const error = await postProcessLine({
      ffmpeg: 'ffmpeg',
      run: async () => {
        throw new Error('boom')
      },
      input: 'a',
      output: 'b',
    }).catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 'FfmpegFailed' })
  })
})
