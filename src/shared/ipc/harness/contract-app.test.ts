import { defaultDictationSettings } from '@shared/dictation/settings'
import { describe, expect, it } from 'vitest'
import { AppSettings, AppSettingsPatch, TURNS_RANGE_MESSAGE, appContract } from './contract-app'

describe('spec 050 AC-30 app settings schema', () => {
  it('defaults: research on, 3 turns, voice pack not skipped, carry on after a break', () => {
    expect(AppSettings.parse({})).toEqual({
      researchEnabled: true,
      maxConcurrentTurns: 3,
      voicePackSkipped: false,
      dictation: defaultDictationSettings,
      memory: 'on',
      continueAfterBreak: true,
    })
  })
  it('settings:update takes any one key, including voicePackSkipped, and refuses an empty patch', () => {
    expect(appContract['settings:update'].input.parse({ voicePackSkipped: true })).toEqual({
      voicePackSkipped: true,
    })
    expect(AppSettingsPatch.safeParse({}).success).toBe(false)
    const out = AppSettingsPatch.safeParse({ maxConcurrentTurns: 9 })
    expect(out.error?.issues[0]?.message).toBe(TURNS_RANGE_MESSAGE)
  })
  it('a dictation patch carries only the fields it names, so it never resets the others (spec 057)', () => {
    expect(AppSettingsPatch.parse({ dictation: { sttModel: 'whisper-tiny' } })).toEqual({
      dictation: { sttModel: 'whisper-tiny' },
    })
    expect(AppSettingsPatch.safeParse({ dictation: { enabled: 'yes' } }).success).toBe(false)
  })
})
