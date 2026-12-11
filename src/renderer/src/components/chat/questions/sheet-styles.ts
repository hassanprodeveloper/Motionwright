import type { CSSProperties } from 'react'

/** Inline styles of the questions sheet (theme tokens only). */
export const frame: CSSProperties = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-container)',
  background: 'var(--color-background-popover)',
  overflow: 'hidden',
}
export const controls: CSSProperties = {
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-0-5)',
}
export const header: CSSProperties = {
  padding: 'var(--spacing-3) var(--spacing-4)',
  background: 'var(--color-background-muted)',
  borderBottom: '1px solid var(--color-border)',
}
