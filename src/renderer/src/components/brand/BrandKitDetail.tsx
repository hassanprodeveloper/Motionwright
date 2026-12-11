import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand-kit'
import { kitDetailView } from './brand-kit-view'
import { SwatchChip } from './SwatchChip'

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
    <Stack gap={1}>
      <Heading level={3}>{title}</Heading>
      {children}
    </Stack>
  )
}

const list = (items: string[]): ReactElement[] =>
  items.map((item) => (
    <Text key={item} as="p">
      {item}
    </Text>
  ))

/**
 * Read-only kit page from kitDetailView(): palette rows (chip + label + hex), fonts, tone, voice, logo
 * (`img` only), Do / Don't lists. No inputs: changes happen in chat ("Edit in chat", primary `Button`);
 * "Delete" opens a confirm dialog owned by the page (brand:delete).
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
    <Stack gap={4}>
      <Stack gap={1}>
        <Heading level={2}>{v.name}</Heading>
        <Text type="supporting">{v.meta}</Text>
      </Stack>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={`${v.name} logo`}
          style={{ maxHeight: 'calc(var(--spacing-12) * 2)' }}
        />
      ) : (
        <></>
      )}
      <Section title="Palette">
        {v.palette.map((c) => (
          <Stack key={c.role} direction="horizontal" gap={2} align="center">
            <SwatchChip hex={c.hex} label={c.label} />
            <Text>{c.label}</Text>
            <Text type="code">{c.hex}</Text>
          </Stack>
        ))}
      </Section>
      <Section title="Fonts">
        <Text as="p">{v.fonts}</Text>
        {fontFields ?? <></>}
      </Section>
      {v.tone ? (
        <Section title="Tone">
          <Text as="p">{v.tone}</Text>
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
      {v.dos.length ? <Section title="Do">{list(v.dos)}</Section> : <></>}
      {v.donts.length ? <Section title="Don't">{list(v.donts)}</Section> : <></>}
      <Stack direction="horizontal" gap={2}>
        <Button label="Edit in chat" variant="primary" onClick={() => onEditInChat(v.id)} />
        <Button label="Delete" variant="destructive" onClick={() => onDelete(v.id)} />
      </Stack>
    </Stack>
  )
}
