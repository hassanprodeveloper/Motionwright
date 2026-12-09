import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { RunningItem } from '../lib/running-view'

/** "2 running ^" above the composer; opens to what is running and how far along it is. */
export function RunningPill({ items }: { items: readonly RunningItem[] }) {
  const [isOpen, setOpen] = useState(false)
  if (items.length === 0) return null
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-2)', justifyItems: 'start' }}>
      {isOpen && (
        <Card variant="muted" padding={3}>
          <div style={{ display: 'grid', gap: 'var(--spacing-3)', minWidth: '16rem' }}>
            {items.map((item) => (
              <div key={item.id} style={{ display: 'grid', gap: 'var(--spacing-1)' }}>
                <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
                  <Spinner size="sm" aria-label="Running" />
                  <Text weight="semibold">{item.label}</Text>
                  <Text type="supporting">{item.detail}</Text>
                </div>
                {item.percent !== undefined && (
                  <ProgressBar
                    label={item.label}
                    isLabelHidden
                    value={item.percent}
                    hasValueLabel
                  />
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
      <Button
        label={`${items.length} running`}
        size="sm"
        aria-expanded={isOpen}
        icon={<Icon icon={isOpen ? 'chevronDown' : 'arrowUp'} />}
        onClick={() => setOpen((o) => !o)}
      />
    </div>
  )
}
