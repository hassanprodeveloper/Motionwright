import { notImplemented } from '../harness/not-implemented'

/** A source file the brand check reads: HTML (style blocks and attributes), CSS or SVG. */
export type SourceFile = { file: string; text: string }

/**
 * Every literal colour a source uses, lower-case `#rrggbb`, deduplicated: CSS declarations (color,
 * background, border, fill, stroke, box-shadow, gradients' stops), inline styles and SVG fill/stroke/
 * stop-color attributes. `currentColor`, `none`, `transparent`, `inherit` and var() are ignored.
 */
export function colorsIn(source: SourceFile): { hex: string; where: string }[] {
  void source
  return notImplemented('colorsIn')
}

/** The primary family of every font-family / font declaration and SVG font-family attribute, lower case. */
export function fontFamiliesIn(source: SourceFile): { family: string; where: string }[] {
  void source
  return notImplemented('fontFamiliesIn')
}
