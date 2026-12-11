import type { ComponentType, SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

/** Stroke glyphs the built-in icon set lacks (same style as NavIcons; no icon package added). */
const make = (d: string): ComponentType<P> =>
  function ShellGlyph(props: P) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <path d={d} />
      </svg>
    )
  }

export const PencilGlyph = make('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4')
export const TrashGlyph = make('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')
export const PlusGlyph = make('M12 5v14M5 12h14')
