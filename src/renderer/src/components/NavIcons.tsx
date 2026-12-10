import type { ComponentType, SVGProps } from 'react'
import type { Page } from '../lib/nav-view'

type P = SVGProps<SVGSVGElement>

/** Small stroke icons for the rail (core Icon has no home/folder glyphs; no icon package added). */
const make = (d: string): ComponentType<P> =>
  function NavGlyph(props: P) {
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

/** The sidebar glyph: a window with its left panel marked; the collapse button of the rail. */
export const SIDEBAR_ICON = make(
  'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16',
)
export const NEW_ICON = make('M12 5v14M5 12h14')

export const NAV_ICONS: Record<Page, ComponentType<P>> = {
  home: make('M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5'),
  gallery: make('M4 5h16v14H4zM4 15l4.5-4.5 4 4 3-3L20 16M15.5 9.2h.01'),
  collections: make('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'),
  library: make('M5 4h3v16H5zM10 4h3v16h-3zM15.2 5.2l2.9-.8 3 14.4-2.9.8z'),
  brand: make(
    'M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.4-1-1.7-1-2.9 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.3 17 3 12 3zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
  ),
  storage: make(
    'M4 6c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2zM4 6v6c0 1.1 3.6 2 8 2s8-.9 8-2V6M4 12v6c0 1.1 3.6 2 8 2s8-.9 8-2v-6',
  ),
  activity: make('M3 12h4l3-8 4 16 3-8h4'),
  setup: make('M14.7 6.3a4 4 0 0 0-5 5L4 17l3 3 5.7-5.7a4 4 0 0 0 5-5l-2.4 2.4-2.3-.7-.7-2.3z'),
  settings: make('M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5'),
}

/** The Claude spark: eight rays from the centre, in the accent colour. */
export const SPARK_ICON = make('M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4')
/** Two arrows going round, for refresh. */
export const REFRESH_ICON = make('M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5')
