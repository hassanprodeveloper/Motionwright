import type { Canvas } from '@shared/canvas'
import type { CraftInput, CssRule } from './types'

const COMMENTS = /\/\*[\s\S]*?\*\//g

function parseDecls(block: string): Record<string, string> {
  const decls: Record<string, string> = {}
  // Split on ; outside parentheses, so url(data:...;base64) and gradients stay whole.
  for (const part of block.split(/;(?![^(]*\))/)) {
    const i = part.indexOf(':')
    if (i > 0) decls[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim()
  }
  return decls
}

/** Rules of a stylesheet. Nested at-rules (@media, @keyframes) are flattened: their inner rules count too. */
export function parseCss(css: string): CssRule[] {
  const rules: CssRule[] = []
  const flat = css.replace(COMMENTS, '').replace(/@[^{;]+\{/g, '')
  for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? '').trim()
    if (selector) rules.push({ selector, decls: parseDecls(m[2] ?? '') })
  }
  return rules
}

const strip = (html: string, tag: string): string =>
  html.replace(new RegExp(`<${tag}\\b[\\s\\S]*?</${tag}>`, 'gi'), ' ')

/** Parses one HTML (or CSS) file for the craft rules. */
export function buildInput(file: string, html: string, canvas: Canvas): CraftInput {
  const styleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(
    (m) => m[1] ?? '',
  )
  const inline = [...html.matchAll(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(
    (m): CssRule => ({ selector: '[style]', decls: parseDecls(m[1] ?? m[2] ?? '') }),
  )
  const isCss = file.toLowerCase().endsWith('.css')
  const text = isCss
    ? ''
    : strip(strip(strip(html, 'script'), 'style'), 'svg').replace(/<[^>]*>/g, ' ')
  return {
    file,
    canvas,
    rules: [...parseCss(isCss ? html : styleBlocks.join('\n')), ...(isCss ? [] : inline)],
    text,
  }
}
