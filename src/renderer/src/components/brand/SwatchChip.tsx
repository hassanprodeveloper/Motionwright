import type { ReactElement } from 'react'

/** One colour chip of a kit; the colour is the kit's data, so it is set inline. */
export function SwatchChip({ hex, label }: { hex: string; label: string }): ReactElement {
  return (
    <span
      title={label}
      aria-label={label}
      role="img"
      style={{
        display: 'inline-block',
        width: 'var(--spacing-6)',
        height: 'var(--spacing-6)',
        borderRadius: 'var(--radius-inner)',
        background: hex,
        border: '1px solid var(--color-border)',
      }}
    />
  )
}
