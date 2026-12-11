// Adapted from Orca src/renderer/src/components/settings/voice/VoiceDictationLanguageSetting.tsx (MIT, © 2026 Lovecast Inc.).
import {
  DICTATION_LANGUAGES,
  DICTATION_LANGUAGE_AUTO,
  engineDictationLanguage,
} from '@shared/dictation/language'
import type { SpeechModelManifest } from '@shared/dictation/types'

export function languageDisplayName(code: string, locale?: string): string {
  try {
    return (
      new Intl.DisplayNames(locale ? [locale] : undefined, { type: 'language' }).of(code) ?? code
    )
  } catch {
    return code
  }
}

/** Auto-detect first, then every language by name, even ones this model lacks: the choice also rates the other models. */
export function languageOptions(
  language: string,
  model: SpeechModelManifest | undefined,
  locale?: string,
): { value: string; label: string }[] {
  const codes = new Set([
    ...(language === DICTATION_LANGUAGE_AUTO ? [] : [language]),
    ...DICTATION_LANGUAGES,
    ...(model?.dictationLanguages ?? []),
  ])
  const collator = new Intl.Collator(locale, { sensitivity: 'base' })
  const named = [...codes]
    .map((code) => ({ value: code, label: languageDisplayName(code, locale) }))
    .sort((a, b) => collator.compare(a.label, b.label))
  return [{ value: DICTATION_LANGUAGE_AUTO, label: 'Auto-detect' }, ...named]
}

/** The help line under the language picker, including why it may do nothing for the selected model. */
export function describeLanguageSetting(
  model: SpeechModelManifest | undefined,
  language: string,
  locale?: string,
): string {
  const ignores = model !== undefined && !model.dictationLanguages
  if (model && ignores) {
    const only = model.languages.length === 1 ? model.languages[0] : undefined
    return only
      ? `The language you speak. ${model.label} always uses ${languageDisplayName(only, locale)}.`
      : `The language you speak. ${model.label} detects it by itself.`
  }
  if (model && language !== DICTATION_LANGUAGE_AUTO && !engineDictationLanguage(model, language)) {
    return `${model.label} doesn't support ${languageDisplayName(language, locale)}, so it detects the language itself.`
  }
  return 'The language you speak. Quality is rated for it.'
}

/** True when the picker has no effect on the selected model, so it is shown disabled. */
export function languageIgnored(model: SpeechModelManifest | undefined): boolean {
  return model !== undefined && !model.dictationLanguages
}
