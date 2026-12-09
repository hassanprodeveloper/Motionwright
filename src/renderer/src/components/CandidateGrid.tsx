import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Candidate } from '@shared/brand-session'
import { candidateLabel } from '../lib/brand-session-view'

type Props = {
  candidates: readonly Candidate[]
  chosen: string | undefined
  onPick: (id: string | null) => void
}

/** Logo candidates: the user's upload and images found on the site. Nothing is chosen automatically. */
export function CandidateGrid({ candidates, chosen, onPick }: Props) {
  if (candidates.length === 0) return <Text type="supporting">No logo yet.</Text>
  return (
    <Grid columns={{ minWidth: 120 }} gap={3}>
      {candidates.map((c) => (
        <Card key={c.id}>
          <Stack gap={2}>
            <img
              src={c.previewUrl}
              alt={candidateLabel(c)}
              style={{
                maxWidth: '100%',
                maxHeight: 'calc(var(--spacing-8) * 2)',
                objectFit: 'contain',
              }}
            />
            <Text type="supporting">{candidateLabel(c)}</Text>
            {chosen === c.id ? (
              <Stack direction="horizontal" gap={2}>
                <Badge label="Chosen" variant="success" />
                <Button label="Remove" size="sm" variant="ghost" onClick={() => onPick(null)} />
              </Stack>
            ) : (
              <Button label="Use as logo" size="sm" onClick={() => onPick(c.id)} />
            )}
          </Stack>
        </Card>
      ))}
    </Grid>
  )
}
