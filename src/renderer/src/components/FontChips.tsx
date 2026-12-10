import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { fontFamilyCss } from '../lib/brand-view'
import type { FontChip } from '../lib/font-chips'

const roleText = (c: FontChip): string =>
  c.roles.length === 2 ? 'Heading and body' : c.roles[0] === 'heading' ? 'Heading' : 'Body'

/** The fonts the user added: a live sample set in the real file, its category, and where it is used. */
export function FontChips({ chips }: { chips: readonly FontChip[] }) {
  return (
    <Stack gap={2}>
      {chips.map((c) => (
        <Card key={c.id}>
          <Stack gap={1}>
            <div
              data-testid="font-sample"
              style={{
                fontFamily: fontFamilyCss(c.family),
                fontSize: 'var(--text-heading-3-size)',
              }}
            >
              {c.family}: Aa Bb Cc 123
            </div>
            <Stack direction="horizontal" gap={2}>
              <Badge label="Your file" variant="neutral" />
              {c.category !== 'unknown' && <Badge label={c.category} variant="neutral" />}
              <Badge
                label={c.roles.length ? roleText(c) : 'Not used yet'}
                variant={c.roles.length ? 'success' : 'warning'}
              />
            </Stack>
            {c.roles.length === 0 && (
              <Text type="supporting">
                Claude will ask if it is for the heading, the body or both.
              </Text>
            )}
          </Stack>
        </Card>
      ))}
    </Stack>
  )
}
