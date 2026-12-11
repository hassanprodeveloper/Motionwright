import type { ReactNode, SVGProps } from 'react'

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

/** A speech bubble with a question mark: the sheet's header glyph. */
export function QuestionBubbleIcon(props: SVGProps<SVGSVGElement>): ReactNode {
  return (
    <svg {...base} {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z" />
      <path d="M10 8.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2" />
      <path d="M12 13.4h.01" />
    </svg>
  )
}

/** A pencil: marks the "Type your answer" field. */
export function PencilIcon(props: SVGProps<SVGSVGElement>): ReactNode {
  return (
    <svg {...base} {...props}>
      <path d="M16.9 3.6a2 2 0 0 1 2.8 2.8L7.5 18.6 3.5 20l1.4-4z" />
      <path d="M14.5 6l3.5 3.5" />
    </svg>
  )
}
