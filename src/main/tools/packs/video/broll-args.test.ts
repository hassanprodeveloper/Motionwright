import { describe, expect, it } from 'vitest'
import { buildBrollArgs, parseFootage, probeFootageArgs } from './broll-args'

const probe = (extra: object[] = []) =>
  JSON.stringify({
    streams: [{ codec_type: 'video', width: 1920, height: 1080 }, ...extra],
    format: { duration: '30.5' },
  })

describe('parseFootage', () => {
  it('reads size, length and whether there is sound', () => {
    expect(parseFootage(probe([{ codec_type: 'audio', codec_name: 'aac' }]))).toEqual({
      width: 1920,
      height: 1080,
      seconds: 30.5,
      hasAudio: true,
      audioCodec: 'aac',
    })
    expect(parseFootage(probe())?.hasAudio).toBe(false)
  })
  it('rejects a file with no video or no length', () => {
    expect(parseFootage('{"streams":[{"codec_type":"audio"}]}')).toBeUndefined()
    expect(parseFootage('nope')).toBeUndefined()
  })
  it('asks ffprobe for json streams and format', () =>
    expect(probeFootageArgs('/a.mp4')).toContain('-show_streams'))
})

describe('buildBrollArgs', () => {
  const base = {
    source: '/s.mp4',
    overlay: '/o.mp4',
    outFile: '/out.mp4',
    width: 1920,
    height: 1080,
    seconds: 30,
  }
  it('overlays each placement only inside its window and keeps the original audio', () => {
    const args = buildBrollArgs({
      ...base,
      audioCodec: 'aac',
      placements: [
        { start: 2, end: 5, mode: 'cutaway' },
        { start: 8, end: 11, mode: 'overlay', position: 'top-right' },
      ],
    })
    const graph = args[args.indexOf('-filter_complex') + 1] ?? ''
    expect(graph).toContain("enable='between(t,2,5)'")
    expect(graph).toContain("enable='between(t,8,11)'")
    expect(graph).toContain('split=2')
    expect(graph).toContain('scale=1920:1080')
    expect(graph).toContain('scale=768:-2')
    expect(graph).toContain('x=W-w-48:y=48')
    expect(args).toEqual(expect.arrayContaining(['-map', '0:a:0?', '-c:a', 'copy', '-t', '30']))
    expect(args.at(-1)).toBe('/out.mp4')
  })
  it('re-encodes sound that is not aac, mp3 or alac', () => {
    const args = buildBrollArgs({
      ...base,
      audioCodec: 'opus',
      placements: [{ start: 1, end: 3, mode: 'cutaway' }],
    })
    expect(args).toEqual(expect.arrayContaining(['-c:a', 'aac']))
  })
  it('does not split for one placement', () => {
    const args = buildBrollArgs({ ...base, placements: [{ start: 1, end: 3, mode: 'cutaway' }] })
    expect(args[args.indexOf('-filter_complex') + 1]).not.toContain('split')
  })
})
