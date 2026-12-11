import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import type { FontCheck } from '@shared/fonts'
import { ADD_FILE, familyOf, fontBadge, fontOptions, valueFor } from '../../lib/font-picker'
import type { FontChoices } from '../../lib/font-picker'

type Props = {
  label: string
  family: string | undefined
  /** The usable check of the draft's family. */
  check: FontCheck | undefined
  /** The last refusal for this field (not installed, offline), shown with its Refresh or Retry button. */
  issue: FontCheck | undefined
  choices: FontChoices
  isRefreshing: boolean
  onPick: (family: string) => void
  onAddFile: () => void
  onRefresh: () => void
}

/** A heading or body font: a dropdown with search (typing only filters), a badge for what it will be in the video, and a refusal message. */
export function FontField({
  label,
  family,
  check,
  issue,
  choices,
  isRefreshing,
  onPick,
  onAddFile,
  onRefresh,
}: Props) {
  const badge = fontBadge(check)
  const again = issue?.family
  return (
    <Stack gap={1}>
      <Selector
        label={label}
        hasSearch
        searchPlaceholder="Search fonts"
        placeholder="Choose a font"
        options={fontOptions(choices, family, check)}
        value={valueFor(family, check, choices)}
        onChange={(value) => {
          if (value === ADD_FILE) return onAddFile()
          const next = value ? familyOf(value) : undefined
          if (next) onPick(next)
        }}
      />
      {badge && (
        <Badge label={badge} variant={check?.state === 'unusable' ? 'warning' : 'neutral'} />
      )}
      {issue && (
        <Banner
          status="warning"
          title={issue.message ?? ''}
          endContent={
            <Stack direction="horizontal" gap={2}>
              {issue.retry && again && (
                <Button label="Retry" size="sm" onClick={() => onPick(again)} />
              )}
              <Button label="Refresh" size="sm" isLoading={isRefreshing} onClick={onRefresh} />
            </Stack>
          }
        />
      )}
    </Stack>
  )
}
