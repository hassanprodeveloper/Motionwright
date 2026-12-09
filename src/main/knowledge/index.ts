import type { StylePack } from '@shared/style'
import { loadStyles } from './styles'

// Bundled at build time, so packaging needs no extra resource copying. Add a style by adding a folder.
const files = import.meta.glob('../../../resources/styles/*/{pack.json,guide.md}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const styles = loadStyles(files, (message) => console.warn(message))

/** Every valid style pack, sorted by name. */
export const listStyles = (): StylePack[] => styles.map((s) => s.pack)

/** The guidance text of a style, or undefined for an unknown id. */
export const styleGuide = (id: string): string | undefined =>
  styles.find((s) => s.pack.id === id)?.guide
