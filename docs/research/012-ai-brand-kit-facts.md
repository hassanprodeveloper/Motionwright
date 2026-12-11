# Spec 012 facts (task 1), run 2026-12-09

Real runs, no invented values. Fixtures live in `src/main/brand-session/fixtures/`.

## node-vibrant and css-tree inside the real Electron main process

Run with `pnpm exec electron <script>`: `process.versions.electron` 45.6.1, Node 24.23.0, in the Electron main process (`app.whenReady`).

- `node-vibrant` 4.0.4 (`node-vibrant/node`) on the app icon resized to 512 px (`fixtures/logo.png`): Vibrant `#f2532c` (population 186), DarkVibrant `#9d3e27`, LightVibrant `#f4896e`, Muted `#847c7c`, DarkMuted `#3a2e29`, LightMuted `#d4b4a4`.
- Same call on a JPEG made from `docs/brand/kit/preview-sheet.png` (512 px): Vibrant `#ec5a37`, LightVibrant `#e28a6b`, Muted `#906653`, DarkMuted `#3b4248`, LightMuted `#d0ab9f`, DarkVibrant `#b44424`. `fixtures/logo-from-jpg.png` is that image as PNG (the app always sends PNG).
- `css-tree` 3.2.1 parsed `:root{--brand:#ff5500} body{font-family:"Inter",sans-serif;color:rgb(10,20,30)}` and returned the three declarations.
- Result: both libraries work in Electron 45.6.1 without a native build. No fallback (`colorthief` + `sharp`) is used.
- Transparent background: a PNG with a transparent canvas and one blue square returned only the blue (no black), so no extra alpha option is needed (unit test `palette.test.ts`).
- In the packaged-app sense (asar) nothing was checked: that belongs to slice 18.

## WCAG formula

Checked against the W3C text, https://www.w3.org/TR/WCAG21/#dfn-relative-luminance and `#dfn-contrast-ratio`:
`L = 0.2126 R + 0.7152 G + 0.0722 B`; each channel `c = c8/255`, linear when `c <= 0.04045` (`c / 12.92`) else `((c + 0.055) / 1.055) ^ 2.4`; contrast `(L1 + 0.05) / (L2 + 0.05)` with L1 the lighter. SC 1.4.3 (AA) asks 4.5:1 for normal text. The older threshold 0.03928 that appears in earlier WCAG 2.0 text and in many copies is not used; the 2.1 text says 0.04045.

## Site cues on three real public pages (fixtures, trimmed to the head and the first 120 KB of CSS)

| Page | What `site-cues` found |
| --- | --- |
| getbootstrap.com | Google Fonts link: Geist Mono and Geist; theme-color `#ffffff` (light entry; the dark `#080a0c` entry is skipped); apple-touch-icon 180x180, icon 32x32; the `mask-icon` is ignored; og:image bootstrap-social.png; custom-property colours from the CSS (neutrals left out) |
| www.python.org | no theme-color; site name `Python.org` from `og:site_name`; relative stylesheet links resolved; fonts from CSS by count (SourceSansProBold first), `Pythonicon` and `Arial` left out |
| tailwindcss.com | `theme-color` is added by a script that is never run, so none is reported; stylesheets found; `var(--font-...)` references are not families |

## Not driven here

Rasterising webp and svg in the renderer is verified in the real app run (see the Decisions log).
