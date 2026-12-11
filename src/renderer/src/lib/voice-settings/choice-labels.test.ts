// Adapted from Orca src/renderer/src/components/settings/voice/VoiceSilenceStopSetting.tsx (MIT, © 2026 Lovecast Inc.).
import { defaultDictationSettings } from '@shared/dictation/settings'
import { describe, expect, it } from 'vitest'
import {
  silenceChoices,
  silencePatch,
  silenceValue,
  unloadChoices,
  unloadPatch,
  unloadValue,
} from './choice-labels'

describe('stop after silence', () => {
  it('offers off, 30 seconds, 1 minute and 2 minutes', () => {
    expect(silenceChoices().map((c) => c.label)).toEqual([
      'Off',
      '30 seconds',
      '1 minute',
      '2 minutes',
    ])
  })
  it('round-trips the saved value', () => {
    expect(silenceValue(defaultDictationSettings)).toBe('60')
    expect(silencePatch('null')).toEqual({ stopAfterSilenceSeconds: null })
    expect(silencePatch('30')).toEqual({ stopAfterSilenceSeconds: 30 })
    expect(silenceValue({ ...defaultDictationSettings, stopAfterSilenceSeconds: null })).toBe(
      'null',
    )
  })
})

describe('keep model loaded', () => {
  it('reads Never for 0 and Always for no limit', () => {
    expect(unloadChoices().map((c) => c.label)).toEqual([
      'Never',
      '5 minutes',
      '15 minutes',
      '60 minutes',
      'Always',
    ])
  })
  it('round-trips the saved value', () => {
    expect(unloadValue(defaultDictationSettings)).toBe('15')
    expect(unloadPatch('0')).toEqual({ unloadModelAfterMinutes: 0 })
    expect(unloadPatch('null')).toEqual({ unloadModelAfterMinutes: null })
  })
})
