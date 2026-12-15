import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand-kit'
import { kitDetailView } from './brand-kit-view'
import { KitFontSpecimens } from './KitFontSpecimens'
import { KitPaletteGrid } from './KitPaletteGrid'
import { KitRules } from './KitRules'

export type BrandKitDetailProps = {
  kit: BrandKit
  /** Logo URL from the element library (`app-media://`), or null. */
  logoUrl: string | null
  onEditInChat: (id: string) => void
  onDelete: (id: string) => void
  /** Font fields (`KitFontFields`) of a saved kit (`brand:setKitFont`); absent when the detail is read-only. */
  fontFields?: ReactElement
}

function Section({ title, children }: { title: string; children: ReactElement | ReactElement[] }) {
  return (
    <Stack gap={3}>
      <Heading level={3}>{title}</Heading>
      {children}
    </Stack>
  )
}

/**
 * Kit page: a hero (logo, name, meta, colour strip, Edit in chat / Delete), then palette swatch cards, font
 * specimens with the font pickers, tone tags, voice, and Do / Don't cards. Read-only apart from the font pickers:
 * changes happen in chat; "Delete" opens the confirm dialog owned by the page (brand:delete).
 */
export function BrandKitDetail({
  kit,
  logoUrl,
  onEditInChat,
  onDelete,
  fontFields,
}: BrandKitDetailProps): ReactElement {
  const v = kitDetailView(kit)
  return (
    <Stack gap={6}>
      <Card padding={5}>
        <Stack gap={4}>
          <Stack direction="horizontal" gap={4} align="center" justify="between">
            <Stack direction="horizontal" gap={4} align="center">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`${v.name} logo`}
                  style={{ maxHeight: 'calc(var(--spacing-12) * 1.5)' }}
                />
              ) : (
                <></>
              )}
              <Stack gap={1}>
                <Heading level={2}>{v.name}</Heading>
                <Text type="supporting">{v.meta}</Text>
              </Stack>
            </Stack>
            <Stack direction="horizontal" gap={2}>
              <Button label="Edit in chat" variant="primary" onClick={() => onEditInChat(v.id)} />
              <Button label="Delete" variant="destructive" onClick={() => onDelete(v.id)} />
            </Stack>
          </Stack>
          <div
            style={{
              display: 'flex',
              height: 'var(--spacing-3)',
              borderRadius: 'var(--radius-inner)',
              overflow: 'hidden',
            }}
          >
            {v.palette.map((c) => (
              <div key={c.role} title={c.label} style={{ flex: 1, background: c.hex }} />
            ))}
          </div>
        </Stack>
      </Card>
      <Section title="Palette">
        <KitPaletteGrid palette={v.palette} />
      </Section>
      <Section title="Fonts">
        <KitFontSpecimens heading={v.headingFont} body={v.bodyFont} />
        {fontFields ? <Card>{fontFields}</Card> : <></>}
      </Section>
      {v.tone ? (
        <Section title="Tone">
          <Stack direction="horizontal" gap={2} wrap="wrap">
            {v.toneTags.map((t) => (
              <Badge key={t} label={t} />
            ))}
          </Stack>
        </Section>
      ) : (
        <></>
      )}
      {v.voice ? (
        <Section title="Voice">
          <Text as="p">{v.voice}</Text>
        </Section>
      ) : (
        <></>
      )}
      <KitRules dos={v.dos} donts={v.donts} />
    </Stack>
  )
}
