import { describe, expect, it } from 'vitest'
import {
  alphaFileName,
  buildRenderArgs,
  failureMessage,
  parseProgressLine,
  renderEnv,
} from './render-args'

const tools = { script: '/hf.js', browser: '/b', ffmpeg: '/f', ffprobe: '/p' }

describe('AC-16 HyperFrames arguments and output parsing (ported from src/main/render)', () => {
  it('builds draft and final arguments', () => {
    expect(
      buildRenderArgs({ compositionDir: '/c', outFile: '/o.mp4', stage: 'draft', fps: 60 }),
    ).toEqual(['render', '/c', '-o', '/o.mp4', '--quality', 'draft', '--fps', '15'])
    expect(
      buildRenderArgs({ compositionDir: '/c', outFile: '/o.mp4', stage: 'final', fps: 60 }),
    ).toEqual(['render', '/c', '-o', '/o.mp4', '--quality', 'looks', '--fps', '60'])
  })
  it('S5 renders transparency natively: webm (VP9 alpha) or mov (ProRes 4444)', () => {
    const base = { compositionDir: '/c', outFile: '/o', stage: 'final' as const, fps: 30 }
    expect(buildRenderArgs({ ...base, alpha: 'webm' })).toEqual([
      'render',
      '/c',
      '-o',
      '/o',
      '--quality',
      'looks',
      '--fps',
      '30',
      '--format',
      'webm',
    ])
    expect(buildRenderArgs({ ...base, alpha: 'prores' })).toEqual([
      'render',
      '/c',
      '-o',
      '/o',
      '--quality',
      'looks',
      '--fps',
      '30',
      '--format',
      'mov',
      '--prores-profile',
      '4444',
    ])
    expect(buildRenderArgs({ ...base })).not.toContain('--format')
  })
  it('S5 names the file by stage and alpha format', () => {
    expect(alphaFileName('final', undefined)).toBe('final.mp4')
    expect(alphaFileName('draft', 'webm')).toBe('draft.webm')
    expect(alphaFileName('final', 'prores')).toBe('final.mov')
  })
  it('sets our tool paths, Node mode and no telemetry', () => {
    expect(renderEnv(tools, { PATH: '/bin' })).toEqual({
      PATH: '/bin',
      ELECTRON_RUN_AS_NODE: '1',
      HYPERFRAMES_BROWSER_PATH: '/b',
      HYPERFRAMES_FFMPEG_PATH: '/f',
      HYPERFRAMES_FFPROBE_PATH: '/p',
      HYPERFRAMES_NO_TELEMETRY: '1',
      HF_CLI_TELEMETRY_DISABLED: '1',
      DO_NOT_TRACK: '1',
    })
  })
  it('does not pass secrets or unrelated variables to the renderer', () => {
    const env = renderEnv(tools, { PATH: '/bin', GITHUB_TOKEN: 't', ANTHROPIC_API_KEY: 'k' })
    expect(env['GITHUB_TOKEN']).toBeUndefined()
    expect(env['ANTHROPIC_API_KEY']).toBeUndefined()
  })
  it('parses progress lines into a fraction and a plain step', () => {
    expect(
      parseProgressLine('@hf-progress {"code":"capture","pct":50,"done":3,"total":90}'),
    ).toEqual({ fraction: 0.5, stage: 'Drawing frames 3 of 90' })
    expect(parseProgressLine('@hf-progress {"code":"encode","pct":99}')).toEqual({
      fraction: 0.99,
      stage: 'Encoding video',
    })
    expect(parseProgressLine('@hf-progress {"code":"new-step","pct":10}')?.stage).toBe('Rendering')
    expect(parseProgressLine('████ 50%')).toBeUndefined()
    expect(parseProgressLine('@hf-progress {broken')).toBeUndefined()
  })
  it('takes the message after the last ✗, shortening paths', () => {
    const err =
      '\u001b[31m✗ Render failed\u001b[0m\n  /home/me/p/x.html broke\n  Try --docker for help\n'
    expect(failureMessage(err, '', '/home/me/p', '/home/me')).toBe(
      'Render failed\n<project>/x.html broke',
    )
    expect(failureMessage('', 'last words', '/p', '/h')).toBe('last words')
    expect(failureMessage('', '', '/p', '/h')).toBe('The renderer stopped without a message.')
  })
})
