import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-color-motion',
  title: 'Color: palettes, OKLCH blends, contrast',
  group: 'craft',
  useWhen:
    'Choosing or animating colors: palettes, gradients, color transitions, and checking text contrast.',
  tags: ['color', 'oklch', 'palette', 'gradient', 'contrast', 'interpolation', 'brand-kit'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'color-motion',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills (MIT) color-motion; rewritten for HyperFrames and GSAP.

Palette rules
- 1 primary + 1 accent + 2-3 neutrals. Contrast comes from lightness, not extra hues.
- With a brand kit applied: use ONLY its palette (black and white allowed). Call brand_get, take hex values by role (primary, background, text, plus any secondary/accent). Verify fails other colors. Need tints or shades? brand_tint_scale gives steps of a kit color. No kit yet: brand_suggest_palette returns checked palettes.
- On dark backgrounds make the accent lighter with moderate chroma. Maximum saturation on dark vibrates and looks cheap.
- Tint neutrals slightly toward the primary hue; pure gray beside a color looks disconnected.

Contrast
- Text 4.5:1 against what is directly behind it (3:1 for very large text, 6% of canvas height or more). Check the real background, including gradients: test the lightest and darkest part under the text.
- Over photos add a scrim: a div with rgba(0,0,0,0.45) (dark text: rgba(255,255,255,0.6)).
- Contrast ratio helper (sRGB, linear light):
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

Never blend in raw sRGB
Blue to yellow or blue to red passes through gray or mud in sRGB. Blend in OKLCH or OKLab. Static gradients can use CSS: background: linear-gradient(in oklch, #2b6cff, #ffb02e). For animated blends, compute the color in JS inside onUpdate so it is a pure function of progress (frame-exact, no library, no network):

  function toOklab(hex) {
    const n = parseInt(hex.slice(1), 16)
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    })
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
  }
  function fromOklab([L, a, b]) {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3)
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3)
    const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3)
    const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
                 -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
                 -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    return lin.map((c) => {
      c = Math.min(1, Math.max(0, c))
      const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
      return Math.round(v * 255)
    })
  }
  const A = toOklab("#2b6cff"), B = toOklab("#ffb02e")
  const mix = { t: 0 }
  tl.to(mix, { t: 1, duration: 1.2, ease: "power2.inOut",
    onUpdate: () => {
      const c = fromOklab(A.map((v, i) => v + (B[i] - v) * mix.t))
      el.style.backgroundColor = "rgb(" + c.join(",") + ")"
    } }, 2)

Because the blend is recomputed from mix.t on every update, seeking to any frame gives the right color.

Gradients that look premium
- Several soft radial-gradients at different positions over a dark base (mesh look); animate only transforms (slow translate and scale of the layers).
- Add faint grain (a tiny local PNG or SVG noise file from assets/) at 3-6% opacity to stop banding.
- Keep gradient stops within about 30 degrees of hue, or go analogous plus one accent.

Checks
- Render a frame, look at gradients for gray midpoints, check text over the busiest area, and confirm every color in the file is a brand-kit hex when a kit is applied.`,
}
