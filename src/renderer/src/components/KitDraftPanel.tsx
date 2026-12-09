import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { DraftView, SessionEdit } from '@shared/brand-session'
import { previewDraft, saveState } from '../lib/brand-session-view'
import { colorFields } from '../lib/brand-view'
import { BrandPreview } from './BrandPreview'
import { CandidateGrid } from './CandidateGrid'
import { DraftColorField, DraftTextField } from './DraftFields'
import { SwatchRow } from './SwatchRow'

type Props = {
  view: DraftView
  error: string | undefined
  onEdit: (patch: SessionEdit) => void
  onPick: (candidateId: string | null) => void
  onUpload: () => void
  onSave: () => void
  onDiscard: () => void
}

/** The draft kit next to the chat: every value with where it came from, editable by hand, then Save or Discard. */
export function KitDraftPanel({ view, error, onEdit, onPick, onUpload, onSave, onDiscard }: Props) {
  const { draft } = view
  const save = saveState(draft)
  return (
    <Card>
      <Stack gap={4}>
        <Heading level={3}>{view.kit ? `Improving ${view.kit.name}` : 'Draft brand kit'}</Heading>
        <DraftTextField
          label="Name"
          field="name"
          value={draft.name ?? ''}
          source={draft.sources.name}
          onCommit={(name) => onEdit({ name })}
        />
        {colorFields.map((f) => (
          <DraftColorField
            key={f.key}
            label={f.label}
            field={`colors.${f.key}`}
            value={draft.colors[f.key] ?? ''}
            source={draft.sources[`colors.${f.key}`]}
            onCommit={(hex) => onEdit({ colors: { [f.key]: hex } })}
          />
        ))}
        <SwatchRow
          swatches={view.swatches}
          onAssign={(role, hex) => onEdit({ colors: { [role]: hex } })}
        />
        {(['heading', 'body'] as const).map((role) => (
          <DraftTextField
            key={role}
            label={role === 'heading' ? 'Heading font' : 'Body font'}
            field={`fonts.${role}`}
            value={draft.fonts[role] ?? ''}
            source={draft.sources[`fonts.${role}`]}
            onCommit={(family) => onEdit({ fonts: { [role]: family } })}
          />
        ))}
        <DraftTextField
          label="Tone"
          field="tone"
          value={draft.tone ?? ''}
          source={draft.sources.tone}
          onCommit={(tone) => onEdit({ tone })}
        />
        <Divider />
        <Stack direction="horizontal" gap={2}>
          <Heading level={4}>Logo</Heading>
          <Button label="Add a logo" size="sm" onClick={onUpload} />
        </Stack>
        <CandidateGrid candidates={view.candidates} chosen={draft.logo} onPick={onPick} />
        <Divider />
        <BrandPreview draft={previewDraft(draft)} kit={view.kit ?? undefined} />
        {error && <Banner status="error" title={error} />}
        {save.reason && <Text type="supporting">{save.reason}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button
            label="Save kit"
            variant="primary"
            isDisabled={save.isDisabled}
            onClick={onSave}
          />
          <Button label="Discard" variant="ghost" onClick={onDiscard} />
        </Stack>
      </Stack>
    </Card>
  )
}
