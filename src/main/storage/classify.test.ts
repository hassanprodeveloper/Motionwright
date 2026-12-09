import { describe, expect, it } from 'vitest'
import { classify, generationOf, moduleOf } from './classify'

const current = (g: string): string | undefined => (g === 'g1' ? 'v3' : undefined)
const cat = (path: string): string => classify(path.split('/'), current)

describe('classify', () => {
  it('counts the current version as outputs and older ones as history', () => {
    expect(cat('data/generations/g1/versions/v3/output.mp4')).toBe('outputs')
    expect(cat('data/generations/g1/versions/v3/composition/index.html')).toBe('outputs')
    expect(cat('data/generations/g1/versions/v2/output.mp4')).toBe('history')
    expect(cat('data/generations/g1/versions/v1/settings.json')).toBe('history')
  })

  it('counts thumbnails and work folders as working', () => {
    expect(cat('data/generations/g1/versions/v3/thumb.jpg')).toBe('working')
    expect(cat('data/generations/g1/versions/v1/thumb.jpg')).toBe('working')
    expect(cat('data/generations/g1/.render/job1/a.mp4')).toBe('working')
    expect(cat('data/generations/g1/work/x.wav')).toBe('working')
    expect(cat('data/generations/g1/audio-work/voice.wav')).toBe('working')
  })

  it('counts both trashes as trash', () => {
    expect(cat('data/trash/abc-2026/generation.json')).toBe('trash')
    expect(cat('data/generations/g1/.trash/2026-01-01/v2/output.mp4')).toBe('trash')
  })

  it('counts sent images as the generation outputs and the media library as libraries', () => {
    expect(cat('data/generations/g1/attachments/a.png')).toBe('outputs')
    expect(cat('data/generations/g1/attachments/a.thumb.jpg')).toBe('outputs')
    expect(cat('data/libraries/media/e1/image.png')).toBe('libraries')
  })

  it('counts libraries and modules', () => {
    expect(cat('data/libraries/voices/index.json')).toBe('libraries')
    expect(cat('data/libraries/music/e1/song.mp3')).toBe('libraries')
    expect(cat('tools/ffmpeg/7.1.0/ffmpeg')).toBe('modules')
  })

  it('puts everything else under other', () => {
    expect(cat('data/generations/g1/generation.json')).toBe('other')
    expect(cat('data/generations/g1/composition/index.html')).toBe('other')
    expect(cat('data/generations/g1/chat.ndjson')).toBe('other')
    expect(cat('data/brand-kits/k1/kit.json')).toBe('other')
    expect(cat('data/mystery/file')).toBe('other')
    expect(cat('tools/state.json')).toBe('other')
    expect(cat('tools/_downloads/ffmpeg.zip')).toBe('other')
    expect(cat('settings.json')).toBe('other')
    expect(cat('somewhere/else')).toBe('other')
  })

  it('treats versions of an unknown generation as history', () => {
    expect(cat('data/generations/zzz/versions/v1/output.mp4')).toBe('history')
  })

  it('finds the generation and module of a path', () => {
    expect(generationOf('data/generations/g1/versions/v1/a'.split('/'))).toBe('g1')
    expect(generationOf('data/trash/x'.split('/'))).toBeUndefined()
    expect(generationOf('data/generations'.split('/'))).toBeUndefined()
    expect(moduleOf('tools/ffmpeg/7/bin'.split('/'))).toBe('ffmpeg')
    expect(moduleOf('tools/state.json'.split('/'))).toBeUndefined()
    expect(moduleOf('tools/_downloads/a'.split('/'))).toBeUndefined()
  })
})
