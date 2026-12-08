import type { Canvas } from '@shared/canvas'
import type { Finding } from '@shared/checks'

export type CssRule = { selector: string; decls: Record<string, string> }

/** One HTML file prepared for the craft rules: its style rules (inline styles included) and its visible text. */
export type CraftInput = {
  file: string
  canvas: Canvas
  rules: readonly CssRule[]
  /** Visible text: the HTML without tags, scripts and styles. */
  text: string
}

/** One design rule over static HTML and CSS. No browser, no model. */
export type CraftRule = (input: CraftInput) => Finding[]
