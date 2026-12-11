import { DESIGN_TARGETS } from '@shared/design-targets'

const pct = (n: number): string => `${Math.round(n * 100)}%`
const targets = Object.values(DESIGN_TARGETS)
  .map((t) => {
    const pages = t.layout === 'single' ? '' : `, ${t.layout} up to ${t.maxPages}`
    const keep = t.keepOut
      .map((k) => `; keep clear: ${k.label} (bottom-right ${pct(k.w)} x ${pct(k.h)})`)
      .join('')
    return `- ${t.id}: ${t.canvas.width}x${t.canvas.height}, ${t.formats.join('/')}${pages}, safe ${pct(t.safe.top)}/${pct(t.safe.right)}/${pct(t.safe.bottom)}/${pct(t.safe.left)}${keep}`
  })
  .join('\n')

/** Internal guidance returned with the pack's first tool load (ADR 0021). */
export const IMAGE_SKILL = `Image design: static HTML/CSS (or inline SVG) exported by the browser to PNG, JPG or PDF.

Workflow
1. Ask only what is missing: the message (headline, key line, call to action), the target and the feel. Use @-mentioned images.
2. image_write with the target and the files; pass user images/logos as elements and use the returned assets/ paths.
3. image_export, end your turn. 4. image_verify; fix every error, re-render; at most 3 passes, then show the user.

Targets (safe insets top/right/bottom/left). A custom size (image_write size, 200-4096 px) keeps the target's rules and insets.
${targets}

Technical rules (export refuses otherwise)
- html, body: margin 0, exactly the canvas size, overflow hidden, a solid or gradient background.
- No <script>, nothing remote, no web fonts by URL. Images only from assets/ (placed elements) or inline SVG/CSS. Brand fonts via @font-face from placed font files, else system fonts.
- carousel: slides/01.html, slides/02.html… each a full page of the canvas size; no index.html. linkedin-document: index.html with one <section class="page"> per page, each the canvas size; no @page rules.

YouTube thumbnail
- Readable at 168x94 (the size in search): at most 4-5 words, text at least 1/6 of the height, heavy weight, outlined or on a solid band.
- One focal subject: a face with a clear emotion or the product, large, cut out or high contrast against a simple background.
- Three elements at most (subject, text, one accent shape). Complement the title, do not repeat it.
- Keep the bottom-right corner clear: the video length badge covers it. Strong colour contrast; avoid the YouTube red/white as the only colours.

Poster
- Hierarchy: one dominant headline or image, then the key details (what, when, where), then the call to action and logo.
- A clear grid and generous margins; at most two type families; align to edges, not centred everything.

Ad (square, landscape, vertical)
- One message and one call to action in a button-like shape. Logo visible but small. Product or benefit first.
- Text short (headline ≤ 7 words). Vertical ads follow story safe areas (top 12%, bottom 20%).

Instagram post / story, LinkedIn post
- Post: 1080x1350 portrait fills the feed; headline in the top half. Story: keep text out of the top 12% and bottom 20%.
- LinkedIn: professional and clear; a chart, a quote or a bold statement; the logo in a corner.

Carousel (slider) and PDF post
- First slide is the hook (a promise or question); one idea per slide; the last slide is the call to action.
- Same grid, fonts, colours and slide numbers on every slide so the set reads as one.

Design quality
- Contrast 4.5:1 for text (3:1 for very large). Put a scrim or solid band under text on photos.
- Smallest text at least 2.5% of the canvas height. No emoji as icons, no default purple-to-blue gradients, no lorem ipsum.
- Brand kit applied: only its palette (black and white allowed) and its heading/body fonts; verify fails anything else.
- Never copy another creator's design, text or photos. Never invent photos: without user images, build the picture from type, shapes and colour.`
