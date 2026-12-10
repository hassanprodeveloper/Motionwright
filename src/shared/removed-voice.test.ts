import { describe, expect, it } from 'vitest'
import { BrandKit, BrandKitInput } from './brand'
import { EditableSettings, GenerationSettings } from './generation'
import { VoiceSetting } from './library'
import { isRemovedPresetVoice } from './removed-voice'

const base = { kind: 'video', destination: 'youtube-video' }
const kitInput = {
  name: 'Acme',
  colors: {
    primary: '#112233',
    secondary: '#445566',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  style: null,
  voice: null,
  tone: 'Friendly',
}
const kit = {
  ...kitInput,
  id: crypto.randomUUID(),
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  logo: null,
  createdAt: 'now',
  updatedAt: 'now',
}

describe('removed preset voices', () => {
  it('recognises old Kokoro ids only', () => {
    expect(isRemovedPresetVoice('af_heart')).toBe(true)
    expect(isRemovedPresetVoice('sample:arlo')).toBe(false)
    expect(isRemovedPresetVoice(null)).toBe(false)
  })

  it('rejects a new write of a preset id with a clear message', () => {
    const r = VoiceSetting.safeParse('af_heart')
    expect(r.success).toBe(false)
    expect(JSON.stringify(r.error?.issues)).toContain('preset voice was removed')
    expect(EditableSettings.partial().safeParse({ voice: 'bm_george' }).success).toBe(false)
    expect(
      BrandKitInput.safeParse({ ...kitInput, voice: { id: 'af_heart', speed: 1 } }).success,
    ).toBe(false)
    expect(
      BrandKitInput.safeParse({ ...kitInput, voice: { id: 'sample:arlo', speed: 1 } }).success,
    ).toBe(true)
  })

  it('reads old generation settings as no voice plus a flag', () => {
    const s = GenerationSettings.parse({ ...base, voice: 'af_heart', captions: true })
    expect(s.voice).toBeNull()
    expect(s.removedVoice).toBe('af_heart')
  })

  it('clears the flag once a voice is chosen', () => {
    const s = GenerationSettings.parse({ ...base, voice: 'sample:arlo', removedVoice: 'af_heart' })
    expect(s.voice).toBe('sample:arlo')
    expect(s.removedVoice).toBeUndefined()
    expect(
      GenerationSettings.parse({ ...base, voice: null, removedVoice: 'af_heart' }).removedVoice,
    ).toBe('af_heart')
  })

  it('reads an old brand kit as no voice plus a flag', () => {
    const k = BrandKit.parse({ ...kit, voice: { id: 'am_adam', speed: 1.1 } })
    expect(k.voice).toBeNull()
    expect(k.removedVoice).toBe('am_adam')
    expect(
      BrandKit.parse({ ...kit, voice: { id: 'sample:arlo', speed: 1 }, removedVoice: 'am_adam' })
        .removedVoice,
    ).toBeUndefined()
  })
})
