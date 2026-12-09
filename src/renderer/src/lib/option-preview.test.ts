import { describe, expect, it, vi } from 'vitest'
import { previewSource, resolvePreviewUrl } from './option-preview'

const ID = '0b3f1c7e-1d2a-4b8e-9c5d-6e7f8a9b0c1d'

describe('previewSource', () => {
  it('maps a sample, a recording and a track to where their audio lives', () => {
    expect(previewSource('sample:arlo')).toEqual({ kind: 'sample', id: 'arlo' })
    expect(previewSource(`rec:${ID}`)).toEqual({ kind: 'library', library: 'voices', id: ID })
    expect(previewSource(`own:${ID}`)).toEqual({ kind: 'library', library: 'voices', id: ID })
    expect(previewSource(`track:${ID}`)).toEqual({ kind: 'library', library: 'music', id: ID })
  })
  it('has nothing to play for presets, generated music, brand kit and empty', () => {
    for (const v of ['af_heart', 'generated', 'brand', '']) expect(previewSource(v)).toBeUndefined()
  })
})

describe('resolvePreviewUrl', () => {
  it('asks for a sample by catalogue id and passes a missing file through', async () => {
    const invoke = vi.fn().mockResolvedValue({ missing: true })
    expect(await resolvePreviewUrl('sample:arlo', invoke)).toEqual({ missing: true })
    expect(invoke).toHaveBeenCalledWith('voices:sampleUrl', { id: 'arlo' })
  })
  it('asks the library for a recording or track and reports a deleted entry as missing', async () => {
    const invoke = vi.fn().mockResolvedValueOnce('app-media://library/music/x/a.mp3')
    expect(await resolvePreviewUrl(`track:${ID}`, invoke)).toEqual({
      url: 'app-media://library/music/x/a.mp3',
    })
    expect(invoke).toHaveBeenCalledWith('library:previewUrl', { library: 'music', id: ID })
    invoke.mockResolvedValueOnce(null)
    expect(await resolvePreviewUrl(`rec:${ID}`, invoke)).toEqual({ missing: true })
  })
})
