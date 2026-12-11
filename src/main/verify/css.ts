/** A CSS rule as the style checks see it: selector and lower-case declarations. */
export type CssRule = { selector: string; decls: Record<string, string> }

const COMMENTS = /\/\*[\s\S]*?\*\//g

/** Declarations of one block; splits on `;` outside parentheses so url(data:…;base64) stays whole. */
export function parseDecls(block: string): Record<string, string> {
  const decls: Record<string, string> = {}
  for (const part of block.split(/;(?![^(]*\))/)) {
    const i = part.indexOf(':')
    if (i > 0)
      decls[part.slice(0, i).trim().toLowerCase()] = part
        .slice(i + 1)
        .replace(/\s+/g, ' ')
        .trim()
  }
  return decls
}

/** Rules of a stylesheet; nested at-rules (@media, @keyframes) are flattened (ported from src/main/guard). */
export function parseCss(css: string): CssRule[] {
  const rules: CssRule[] = []
  const flat = css.replace(COMMENTS, '').replace(/@[^{;]+\{/g, '')
  for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? '').replace(/\s+/g, ' ').trim()
    if (selector) rules.push({ selector, decls: parseDecls(m[2] ?? '') })
  }
  return rules
}

/** Style blocks and inline `style` attributes of an HTML/SVG file, or the whole file for `.css`. */
export function rulesOf(file: string, text: string): CssRule[] {
  if (file.toLowerCase().endsWith('.css')) return parseCss(text)
  const blocks = [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1] ?? '')
  const inline = [...text.matchAll(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(
    (m): CssRule => ({ selector: '[style]', decls: parseDecls(m[1] ?? m[2] ?? '') }),
  )
  return [...parseCss(blocks.join('\n')), ...inline]
}

/** `name="value"` attributes of the given names anywhere in the markup, in document order. */
export function attributesOf(
  text: string,
  names: readonly string[],
): { name: string; value: string }[] {
  const re = new RegExp(`\\s(${names.join('|')})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'gi')
  return [...text.matchAll(re)].map((m) => ({
    name: (m[1] ?? '').toLowerCase(),
    value: m[2] ?? m[3] ?? '',
  }))
}
