// Adapted from Orca src/renderer/src/components/settings/voice/{VoiceWordsSettings,VoiceVocabularySetting}.tsx (MIT, © 2026 Lovecast Inc.).
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import { MAX_DICTATION_TERMS } from '@shared/dictation/dictionary'
import type { DictationTerm } from '@shared/dictation/types'
import {
  addVocabularyTerm,
  chipsBySpelling,
  removeVocabularyTerm,
} from '../../../lib/voice-settings/vocabulary'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import type { VoiceSectionProps } from './voice-types'

/** Personal terms only: each chip is one spelling, with what the model mishears it as. */
export function VocabularyEditor(props: {
  terms: readonly DictationTerm[]
  onChange: (terms: readonly DictationTerm[]) => void
}): ReactNode {
  const { terms, onChange } = props
  const [term, setTerm] = useState('')
  const [heardAs, setHeardAs] = useState('')
  const canAdd = terms.length < MAX_DICTATION_TERMS && term.trim() !== ''
  const add = (): void => {
    if (!canAdd) return
    onChange(addVocabularyTerm(terms, term, heardAs))
    setTerm('')
    setHeardAs('')
  }
  return (
    <VStack gap={2}>
      {terms.length > 0 && (
        <ul
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--spacing-1-5)',
            margin: 0,
            padding: 0,
            listStyle: 'none',
          }}
        >
          {chipsBySpelling(terms).map((chip) => (
            <li
              key={chip.term}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-1)' }}
            >
              <Text type="supporting">
                {chip.term}
                {chip.aliases.length > 0 ? ` ← ${chip.aliases.join(', ')}` : ''}
              </Text>
              <Button
                label={`Remove ${chip.term}`}
                size="sm"
                variant="ghost"
                isIconOnly
                icon={<Icon icon="close" size="xsm" />}
                onClick={() => onChange(removeVocabularyTerm(terms, chip.term))}
              />
            </li>
          ))}
        </ul>
      )}
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)', alignItems: 'end' }}
      >
        <TextInput
          label="Word or phrase"
          size="sm"
          value={term}
          placeholder="Word or phrase"
          onChange={setTerm}
          onEnter={add}
        />
        <TextInput
          label="Heard as (optional)"
          size="sm"
          value={heardAs}
          placeholder="Heard as (optional)"
          onChange={setHeardAs}
          onEnter={add}
        />
        <Button label="Add" size="sm" isDisabled={!canAdd} onClick={add} />
      </div>
    </VStack>
  )
}

/** What dictation does to the words it hears: filler removal and the spelling dictionary. */
export function WordsSection({ voice, onChange }: VoiceSectionProps): ReactNode {
  return (
    <SettingsCard title="Words">
      <SettingsRow
        title="Remove filler words"
        description="Drops “um” and “uh”."
        control={
          <Switch
            label="Remove filler words"
            isLabelHidden
            value={voice.removeFillerWords}
            onChange={(on) => onChange({ removeFillerWords: on })}
          />
        }
      />
      <SettingsRow
        title="Vocabulary"
        description="Names and code terms to spell your way. Add what the model mishears it as, if it keeps getting it wrong."
        detail={
          <VocabularyEditor
            terms={voice.dictationTerms}
            onChange={(t) => onChange({ dictationTerms: [...t] })}
          />
        }
      />
    </SettingsCard>
  )
}
