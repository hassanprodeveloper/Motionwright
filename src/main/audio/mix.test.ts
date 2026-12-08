import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { buildMixArgs, mixSoundtrack } from './mix'

describe('buildMixArgs', () => {
  const base = { seconds: 20, out: '/o/soundtrack.wav' }

  it('mixes narration at full level over music at -20 dB that ducks while narration speaks', () => {
    const args = buildMixArgs({ ...base, narration: '/n.wav', music: '/m.wav' })
    const graph = args[args.indexOf('-filter_complex') + 1] ?? ''
    expect(args.filter((a) => a === '-i')).toHaveLength(2)
    expect(graph).toContain('volume=-20dB')
    expect(graph).toContain('sidechaincompress')
    expect(graph).toContain('afade=t=out:st=19:d=1')
    expect(graph).toContain('amix=inputs=2')
    expect(graph).not.toMatch(/\[0:a\][^;]*volume/) // narration is never turned down
  })

  it('plays music alone at -14 dB with a one second fade out', () => {
    const graph = buildMixArgs({ ...base, music: '/m.wav' }).join(' ')
    expect(graph).toContain('volume=-14dB')
    expect(graph).toContain('afade=t=out:st=19:d=1')
    expect(graph).not.toContain('sidechaincompress')
  })

  it('passes narration alone through without music', () => {
    const args = buildMixArgs({ ...base, narration: '/n.wav' })
    expect(args.join(' ')).not.toContain('volume=')
    expect(args.filter((a) => a === '-i')).toHaveLength(1)
  })

  it('writes 44.1 kHz stereo 16-bit WAV of exactly the video length and overwrites', () => {
    const args = buildMixArgs({ ...base, music: '/m.wav' })
    expect(args).toContain('-y')
    expect(args.slice(args.indexOf('-t'), args.indexOf('-t') + 2)).toEqual(['-t', '20'])
    expect(args).toContain('pcm_s16le')
    expect(args.at(-1)).toBe('/o/soundtrack.wav')
  })

  it('refuses a mix with nothing to mix', () => {
    expect(() => buildMixArgs(base)).toThrow(/nothing/i)
  })
})

describe('mixSoundtrack', () => {
  it('runs ffmpeg with the built arguments', async () => {
    const calls: string[][] = []
    await mixSoundtrack({
      ffmpeg: '/bin/ffmpeg',
      run: async (file, args) => {
        calls.push([file, ...args])
      },
      music: '/m.wav',
      seconds: 5,
      out: '/o.wav',
    })
    expect(calls[0]?.[0]).toBe('/bin/ffmpeg')
    expect(calls[0]).toContain('/o.wav')
  })

  it('turns an ffmpeg failure into a plain error', async () => {
    await expect(
      mixSoundtrack({
        ffmpeg: '/bin/ffmpeg',
        run: async () => {
          throw new Error('boom')
        },
        music: '/m.wav',
        seconds: 5,
        out: '/o.wav',
      }),
    ).rejects.toThrow(/could not mix/i)
  })
})

const ffmpeg = join(homedir(), 'Library/Application Support/Motionwright/tools/ffmpeg/6.1.1/ffmpeg')
const real = existsSync(ffmpeg) ? describe : describe.skip

real('mixSoundtrack with the real ffmpeg', () => {
  const run = (file: string, args: string[]) =>
    promisify(execFile)(file, args).then(() => undefined)
  /** Mean level of the low band only, where the 220 Hz music lives and the 3 kHz narration does not. */
  const musicLevel = async (file: string, from: number, to: number): Promise<number> => {
    const { stderr } = await promisify(execFile)(ffmpeg, [
      '-hide_banner',
      '-ss',
      String(from),
      '-t',
      String(to - from),
      '-i',
      file,
      '-af',
      'lowpass=f=300,volumedetect',
      '-f',
      'null',
      '-',
    ])
    return Number(/mean_volume: (-?[\d.]+) dB/.exec(stderr)?.[1])
  }

  it('lowers the music while narration speaks and keeps the exact length', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-mix-'))
    const tone = async (name: string, freq: number, seconds: number) => {
      const file = join(dir, name)
      await run(ffmpeg, [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `sine=frequency=${String(freq)}:duration=${String(seconds)}`,
        '-af',
        'volume=18dB', // lavfi sine is -18 dBFS; bring it to full scale
        file,
      ])
      return file
    }
    const music = await tone('music.wav', 220, 12)
    const narration = join(dir, 'narration.wav')
    // 4 seconds of speech-level tone, then silence
    await run(ffmpeg, [
      '-y',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=3000:duration=4',
      '-af',
      'volume=12dB,apad=whole_dur=12',
      narration,
    ])
    const out = join(dir, 'soundtrack.wav')
    await mixSoundtrack({ ffmpeg, run, narration, music, seconds: 12, out })
    const speaking = await musicLevel(out, 1, 3)
    const quiet = await musicLevel(out, 6, 8)
    expect(quiet).toBeGreaterThan(-29) // -20 dB sine reads -23, minus 3 dB for mono to stereo
    expect(quiet).toBeLessThan(-22)
    expect(quiet - speaking).toBeGreaterThan(6) // ducked by roughly 8 dB while the narration speaks
    const { stderr } = await promisify(execFile)(ffmpeg, [
      '-hide_banner',
      '-i',
      out,
      '-f',
      'null',
      '-',
    ])
    expect(stderr).toMatch(/Duration: 00:00:12\.0/)
  })
})
