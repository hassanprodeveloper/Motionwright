import type { BrandColors } from '@shared/brand'

/** The kit's main, accent, background and text colours as round dots, drawn by the app. */
export function ColorDots({ colors }: { colors: BrandColors }) {
  const list = [colors.primary, colors.accent, colors.background, colors.text]
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', gap: 'var(--spacing-3)' }}>
      {list.map((color, i) => (
        <span
          key={i}
          style={{
            width: 'calc(var(--spacing-6) * 1.5)',
            height: 'calc(var(--spacing-6) * 1.5)',
            borderRadius: '50%',
            background: color,
            border: 'var(--border-width) solid var(--color-border)',
          }}
        />
      ))}
    </span>
  )
}
