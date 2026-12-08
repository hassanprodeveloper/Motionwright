import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { draftFromKit, emptyDraft, inputFromDraft, kitProblems } from '../lib/brand-view'
import type { KitDraft } from '../lib/brand-view'
import { plainReason } from '../lib/library-view'
import type { BrandApi } from '../lib/use-brand'
import { BrandFields } from './BrandFields'

type Props = { initial?: BrandKit; api: BrandApi; onClose: () => void }

/** Create or edit one kit. Save stays disabled until every problem is fixed, and says why. */
export function BrandEditor({ initial, api, onClose }: Props) {
  const [kit, setKit] = useState<BrandKit | undefined>(initial)
  const [draft, setDraft] = useState<KitDraft>(initial ? draftFromKit(initial) : emptyDraft())
  const [error, setError] = useState('')
  const problems = kitProblems(draft)

  const save = async () => {
    setError('')
    try {
      const input = inputFromDraft(draft)
      const saved = kit ? await api.update(kit.id, input) : await api.create(input)
      setKit(saved)
    } catch (e) {
      setError(plainReason(e, 'Could not save the kit.'))
    }
  }

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Button label="Back" variant="ghost" onClick={onClose} />
        <Heading level={1}>{kit ? 'Edit brand kit' : 'New brand kit'}</Heading>
      </Stack>
      <BrandFields
        draft={draft}
        styles={api.styles}
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />
      {problems.map((p) => (
        <Text key={p} type="supporting">
          {p}
        </Text>
      ))}
      {error && <Text type="supporting">{error}</Text>}
      <Stack direction="horizontal" gap={2}>
        <Button
          label="Save"
          variant="primary"
          isDisabled={problems.length > 0}
          onClick={() => void save()}
        />
        <Button label="Close" variant="ghost" onClick={onClose} />
      </Stack>
    </Stack>
  )
}
