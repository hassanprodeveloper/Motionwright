import type { Swatch } from '@shared/style'

/** Three colour chips drawn by the app, so a style can be previewed without rendering anything. */
export function SwatchStrip({ swatch }: { swatch: Swatch }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        overflow: 'hidden',
        borderRadius: 'var(--radius-element)',
        border: 'var(--border-width) solid var(--color-border)',
      }}
    >
      {swatch.map((color, i) => (
        <span
          key={i}
          style={{ width: 'var(--spacing-4)', height: 'var(--spacing-4)', background: color }}
        />
      ))}
    </span>
  )
}
