// Adapted from Orca src/renderer/src/components/settings/voice/VoiceSilenceStopSetting.tsx and VoiceModelUnloadSetting.tsx (MIT, © 2026 Lovecast Inc.).
import {
  STOP_AFTER_SILENCE_SECONDS_CHOICES,
  stopAfterSilenceSeconds,
} from '@shared/dictation/silence-stop'
import {
  UNLOAD_MODEL_AFTER_MINUTES_CHOICES,
  unloadModelAfterMinutes,
} from '@shared/dictation/unload'
import type { DictationSettings } from '@shared/dictation/settings'

type Choice = { value: string; label: string }
const NULL_VALUE = 'null'

const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`

export function silenceChoices(): Choice[] {
  return STOP_AFTER_SILENCE_SECONDS_CHOICES.map((seconds) => ({
    value: seconds === null ? NULL_VALUE : String(seconds),
    label:
      seconds === null
        ? 'Off'
        : seconds % 60 === 0
          ? plural(seconds / 60, 'minute')
          : plural(seconds, 'second'),
  }))
}

export function silenceValue(voice: DictationSettings): string {
  const seconds = stopAfterSilenceSeconds(voice)
  return seconds === null ? NULL_VALUE : String(seconds)
}

export function silencePatch(value: string): Pick<DictationSettings, 'stopAfterSilenceSeconds'> {
  return { stopAfterSilenceSeconds: value === NULL_VALUE ? null : Number(value) }
}

/** The row asks how long to keep the model, so never unloading reads Always and unloading at once Never. */
export function unloadChoices(): Choice[] {
  return UNLOAD_MODEL_AFTER_MINUTES_CHOICES.map((minutes) => ({
    value: minutes === null ? NULL_VALUE : String(minutes),
    label: minutes === null ? 'Always' : minutes === 0 ? 'Never' : plural(minutes, 'minute'),
  }))
}

export function unloadValue(voice: DictationSettings): string {
  const minutes = unloadModelAfterMinutes(voice)
  return minutes === null ? NULL_VALUE : String(minutes)
}

export function unloadPatch(value: string): Pick<DictationSettings, 'unloadModelAfterMinutes'> {
  return { unloadModelAfterMinutes: value === NULL_VALUE ? null : Number(value) }
}
