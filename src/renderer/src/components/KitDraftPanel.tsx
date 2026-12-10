import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import type { DraftView, SessionEdit } from '@shared/brand-session'
import { previewDraft } from '../lib/brand-session-view'
import { colorFields } from '../lib/brand-view'
import { draftFontCss, fontChips, logoCandidates } from '../lib/font-chips'
import { BrandPreview } from './BrandPreview'
import { CandidateGrid } from './CandidateGrid'
import { DraftColorField, DraftTextField } from './DraftFields'
import { FontChips } from './FontChips'
import { KitFontFields } from './KitFontFields'
import type { FontPanel } from './KitFontFields'
import { SwatchRow } from './SwatchRow'

type Props = {
  view: DraftView
  error: string | undefined
  onEdit: (patch: SessionEdit) => void
  onPick: (candidateId: string | null) => void
  onUpload: () => void
  fonts: FontPanel
}

/** The draft kit next to the chat: every value with where it came from, editable by hand, saved as you go. */
export function KitDraftPanel({ view, error, onEdit, onPick, onUpload, fonts }: Props) {
  const { draft } = view
  const chips = fontChips(view.candidates, draft)
  return (
    <Card>
      <Stack gap={4}>
        <Heading level={3}>{view.kit ? 'Brand kit' : 'Draft brand kit'}</Heading>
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
        <KitFontFields view={view} fonts={fonts} />
        {chips.length > 0 && <FontChips chips={chips} />}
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
        <CandidateGrid
          candidates={logoCandidates(view.candidates)}
          chosen={draft.logo}
          onPick={onPick}
        />
        <Divider />
        <BrandPreview
          draft={previewDraft(draft)}
          kit={view.kit ?? undefined}
          extraCss={draftFontCss(view.candidates)}
        />
        {error && <Banner status="error" title={error} />}
      </Stack>
    </Card>
  )
}
