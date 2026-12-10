import type { ReactElement } from 'react'
import type { ElementKind } from '@shared/elements'

/** Stroke paths per element kind (core Icon has no image/font/music glyphs; no icon package added). */
const PATHS: Record<ElementKind, string> = {
  image: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 3-3L20 16M15.5 9.2h.01',
  logo: 'M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16.1 7.1 19l1.2-5.8L4 9.3l5.6-.7z',
  font: 'M5 19L11 5h2l6 14M8 13h8',
  voice: 'M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3',
  music: 'M9 18V6l10-2v12M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM19 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3',
}

/** The small glyph of an element kind, sized to the text around it. */
export function KindGlyph({ kind }: { kind: ElementKind }): ReactElement {
  return (
    <svg
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[kind]} />
    </svg>
  )
}
