/** Internal guidance returned with the pack's first tool load (ADR 0021). */
export const LOGO_SKILL = `Logo design as hand-written SVG.

Workflow
1. Ask only what is missing: the name, what the brand does, who it is for, 2-3 feel words, colours to use or avoid, and where the logo will live (channel avatar, app icon, shop sign).
2. logo_create with 3-4 concepts that differ in kind, not just colour: a wordmark, a lettermark/monogram, a symbol, a combination mark (symbol + name). Give each a one-line rationale.
3. logo_verify the concepts, fix errors, show the user and let them pick.
4. logo_refine the chosen one as many times as needed (each call is a new version). logo_verify again.
5. logo_export when the user is happy: SVG plus PNGs (favicon 16/32, avatar 256-1024).

Principles
- Simple and memorable: one idea, few shapes. It must read at 16 px (favicon) and as one solid colour.
- Distinctive: avoid clichés (light bulbs for ideas, globes, swooshes, generic letter-in-a-circle unless it is crafted).
- Balanced geometry: build on a grid, consistent stroke weights and corner radii, optical (not mathematical) centring.
- Colour: one or two colours (at most four). It must also work in black on white and white on black.
- Type in wordmarks: pick a weight that survives small sizes; tune letter spacing by hand; avoid thin scripts.
- Never copy or imitate an existing brand's mark, and never use trademarked symbols.

SVG rules (the checks fail otherwise)
- One <svg> with xmlns and a square viewBox, e.g. viewBox="0 0 512 512"; no width/height needed.
- Flat shapes: <path>, <circle>, <rect>, <polygon>, <g>. Gradients sparingly; no filters for the core mark.
- No <script>, event handlers, <foreignObject>, <image> or external links.
- No live <text>: fonts are not embedded, so draw letters as paths (the check warns on <text>).
- Strokes at least 1% of the viewBox (5 px at 512) or they vanish at small sizes; prefer filled shapes.
- Brand kit applied: only its palette colours (black and white allowed).`
