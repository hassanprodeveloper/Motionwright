import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildRenderArgs, failureMessage, renderEnv } from './hyperframes-args'
import { parseProgressLine } from './progress'

const fixture = (name: string): string =>
  readFileSync(join(import.meta.dirname, 'fixtures', name), 'utf8')

describe('parseProgressLine on a recorded Hyperframes 0.10.25 render', () => {
  const events = fixture('hyperframes-draft.stdout.txt')
    .split(/\r?\n/)
    .flatMap((l) => parseProgressLine(l) ?? [])

  it('finds the machine-readable progress lines among the decorative bars', () => {
    expect(events.length).toBeGreaterThan(10)
  })
  it('never goes backwards and stays inside 0 to 1', () => {
    for (const [i, e] of events.entries()) {
      expect(e.fraction).toBeGreaterThanOrEqual(0)
      expect(e.fraction).toBeLessThanOrEqual(1)
      if (i > 0) expect(e.fraction).toBeGreaterThanOrEqual(events[i - 1]?.fraction ?? 0)
    }
  })
  it('names the stages in plain words, with frame counts while capturing', () => {
    const stages = new Set(events.map((e) => e.stage))
    expect(stages).toContain('Preparing the composition')
    expect([...stages].some((s) => /^Drawing frames \d+ of \d+$/.test(s))).toBe(true)
    expect([...stages].some((s) => /^Encoding video/.test(s))).toBe(true)
  })
})

describe('parseProgressLine', () => {
  it('ignores other lines and bad json', () => {
    expect(parseProgressLine('  ██░░  5%  Compiling composition')).toBeUndefined()
    expect(parseProgressLine('@hf-progress {nope')).toBeUndefined()
    expect(parseProgressLine('@hf-result {"version":1}')).toBeUndefined()
  })
  it('falls back to stage text for an unknown code', () => {
    expect(parseProgressLine('@hf-progress {"code":"mystery","pct":50}')).toEqual({
      fraction: 0.5,
      stage: 'Rendering',
    })
  })
})

describe('buildRenderArgs', () => {
  const base = { compositionDir: '/c', outFile: '/o/draft.mp4', footage: [] as string[] }
  it('draft is rough and light', () => {
    const args = buildRenderArgs({ ...base, stage: 'draft' })
    expect(args.slice(0, 4)).toEqual(['render', '/c', '-o', '/o/draft.mp4'])
    expect(args).toEqual(expect.arrayContaining(['--quality', 'draft', '--fps', '15']))
  })
  it('final is full quality at 30 fps', () => {
    const args = buildRenderArgs({ ...base, stage: 'final' })
    expect(args).toEqual(expect.arrayContaining(['--quality', 'looks', '--fps', '30']))
  })
  it('final uses the preset frame rate, draft stays light', () => {
    expect(buildRenderArgs({ ...base, stage: 'final', fps: 24 })).toContain('24')
    expect(buildRenderArgs({ ...base, stage: 'draft', fps: 24 })).toContain('15')
  })
})

describe('renderEnv', () => {
  it('points Hyperframes at our tools and switches telemetry off', () => {
    const env = renderEnv({ browser: '/b', ffmpeg: '/f', ffprobe: '/p' }, { PATH: 'x' })
    expect(env).toMatchObject({
      HYPERFRAMES_BROWSER_PATH: '/b',
      HYPERFRAMES_FFMPEG_PATH: '/f',
      HYPERFRAMES_FFPROBE_PATH: '/p',
      HYPERFRAMES_NO_TELEMETRY: '1',
      DO_NOT_TRACK: '1',
      ELECTRON_RUN_AS_NODE: '1',
      PATH: 'x',
    })
  })
})

describe('failureMessage', () => {
  it('takes the human message after the failure heading, without noise', () => {
    const text = failureMessage(fixture('hyperframes-script-error.stderr.txt'), '', '/work')
    expect(text).toContain('sub_timeline_script_failure')
    expect(text).toContain('ReferenceError: nope is not defined')
    expect(text).not.toContain('[WARN]')
    expect(text).not.toContain('Try --docker')
  })
  it('falls back to the tail of the output, with the home folder hidden', () => {
    const text = failureMessage(`noise\n/Users/me/x failed`, '', '/work', '/Users/me')
    expect(text).toContain('~/x failed')
  })
  it('says something when there is no output at all', () => {
    expect(failureMessage('', '', '/work')).toMatch(/without a message/i)
  })
})
