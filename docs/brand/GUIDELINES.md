# Motionwright: Logo Guidelines

Status: final artwork v1 · Direction: "Ease" · Not trademark-cleared (see Handover)

## 1. The logo

**Idea:** a lowercase **m** drawn as one smooth path that ends in a ball. The path is the motion; the ball is the thing being moved. It says "motion" without a play button, film strip or sparkle.

**The ember ball is the one accent.** It repeats as the dots on both **i** letters in the wordmark.

| Version           | Use it for                                                     |
| ----------------- | -------------------------------------------------------------- |
| Horizontal lockup | Default. Website header, README, docs, slides.                 |
| Stacked lockup    | Square or tall spaces: social cards, posters, splash screen.   |
| Symbol            | App icon, avatar, favicon, anywhere the name is already shown. |
| Wordmark          | Rare. Only when the symbol already appears nearby.             |

Each version exists in five colourways, all in `kit/`:

| Name              | When                                                                         |
| ----------------- | ---------------------------------------------------------------------------- |
| `color`           | Light backgrounds. The default.                                              |
| `reversed`        | Ink or dark backgrounds. Slightly thinner strokes so it does not look heavy. |
| `black` / `white` | One-colour printing, stamps, embroidery, fax-style contexts.                 |
| `ember`           | One-colour on paper or ink when a brand colour is wanted.                    |

## 2. Clear space

Keep a clear zone of **1 × ball** (the diameter of the ember ball) on every side of any version. The zone scales with the logo, never a fixed distance.

## 3. Minimum size

| Version    | Screen                                   | Print      |
| ---------- | ---------------------------------------- | ---------- |
| Horizontal | 120 px wide                              | 30 mm wide |
| Stacked    | 72 px wide                               | 20 mm wide |
| Symbol     | 24 px, or 16 px using the small-size cut | 8 mm       |

Below 32 px always use the **small-size cut** (`symbol-small-*`, `icons/app-icon-small.svg`). It has thicker strokes and a bigger ball.

These minimums come from the render tests, not from print proofs. Re-check them with your printer.

## 4. Colour

| Name               | HEX       | RGB           | CMYK (approx.) |
| ------------------ | --------- | ------------- | -------------- |
| Ember (accent)     | `#F2542D` | 242, 84, 45   | 0, 65, 81, 5   |
| Ink (primary)      | `#14110F` | 20, 17, 15    | 0, 15, 25, 92  |
| Paper (background) | `#FAF7F2` | 250, 247, 242 | 0, 1, 3, 2     |

CMYK values are a plain conversion for orientation. Ask the printer for the nearest spot or CMYK match and proof it.

**Contrast:**

- Ink on Paper is 17.6 : 1 (all text).
- Paper on Ink is 17.6 : 1 (all text).
- Ink on Ember is 5.5 : 1 (large and small text).
- **Ember on white is 3.45 : 1. Use it for shapes, nodes and large UI only. Never for body text.**

**Approved logo and background pairs:** colour on Paper or white · reversed on Ink · white on Ember · black on white. On photos, use the white or black version over a calm area, or the ink tile (the app icon shape).

## 5. Typography

- **Wordmark:** Manrope Bold, outlined, with the dots of both **i** replaced by round ember nodes. It is artwork, not a font. Never retype it.
- **Product and docs:** Manrope for headings, any clean system sans for body. Web fallback: `"Manrope", system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Licence:** Manrope is under the SIL Open Font License 1.1 (copy in `kit/FONT-LICENSE-OFL.txt`). Outlining it into a logo is allowed.

## 6. Don'ts

- Don't stretch, squash, rotate or skew it.
- Don't recolour outside the palette or put ember on ember.
- Don't add shadows, outlines, gradients or glows.
- Don't separate the ball from the m, or move it.
- Don't rearrange or resize the parts of a lockup.
- Don't place the colour version on dark or busy backgrounds. Use `reversed`, or a container.
- Don't recreate the wordmark by typing it.
- Don't use the app-icon tile as the logo on a page. It is an icon.

## 7. Files

```text
docs/brand/
  GUIDELINES.md            this page
  kit/
    symbol/                master symbol + small-size cut, 5 colourways each (SVG)
    lockup/                horizontal + stacked, 5 colourways each (SVG)
    wordmark/              wordmark only, 5 colourways (SVG)
    icons/                 app icon, favicon, avatar, maskable, apple-touch (SVG, PNG, ICO, manifest)
    png/                   ready-made PNG exports of the symbol and lockups
    board-slides/          presentation board, one PNG per slide
    preview-sheet.png      the test sheet: sizes, backgrounds, one-colour, blur, mirror
  source/                  scripts that generate the SVG artwork in kit/
```

Use SVG wherever possible. Use PNG only where SVG is not accepted.

**App icon for the desktop app:** `kit/icons/app-icon-1024.png` is the source for the macOS and Windows icons. It is a full tile with rounded corners, and the packaging tool should generate `.icns` and `.ico` from it.

## 8. Handover notes

- **No live text, no raster, no filters, no gradients** in any final SVG. Checked with the audit script: both symbols score 100/100. Lockups score 89 to 90 only because of the diagonal strokes of the typeface's **w** (expected for type), and are wider than 4.5 : 1, which is why the stacked version and the symbol exist.
- **Not trademark-cleared.** Search trademark databases and do a reverse-image search for similar marks before public use.
- **Overlapping shapes, not merged.** The ball overlaps the right stem as two shapes of different colours (a single shape in one-colour files). That is fine for screens and most print. For vinyl cutting or embroidery, ask a designer to unite the shapes.
- **Rotated 180 degrees the symbol reads as a "w".** That reads well for Motionwright (M and w). Do not use rotated.
- **Colours were chosen by eye and contrast-checked, not tested in print or in a colour-blind simulation.** Ember and Ink differ strongly in value, so the symbol survives greyscale.

## 9. Regenerating the kit

`source/` holds the generator. It needs Python 3 with `fonttools` and `uharfbuzz`, plus the Manrope variable font (SIL OFL) instanced at weight 700 as `fonts/Manrope-700.ttf` next to the scripts. Then run `make_kit.py`. Edit the palette or geometry constants in `build.py` and re-run to regenerate every SVG colourway. Running it from a clean copy reproduces the committed SVGs exactly.

The PNG and ICO exports, the board slides (`board-spec.json`) and the test sheet were made with the render, presentation and preview scripts of the open-source [logo-design skill](https://github.com/kaankiziltug/logo-design-skill) (MIT). They are not produced by `make_kit.py`, so re-export them with those scripts after changing the artwork.

## 10. App assets

`docs/brand/source/make_app_assets.py` generates everything the app and its packaging need. It needs the `logo-design` skill scripts (`LOGO_SKILL_DIR=<path>`) and runs on macOS (`iconutil`, `sips`). Sources land in `kit/app-src/`; outputs are committed.

| Asset                                           | Location                                    | Used by                     |
| ----------------------------------------------- | ------------------------------------------- | --------------------------- |
| `icon.icns`, `icon.ico`, `icon.png` (1024)      | `build/`                                    | electron-builder (app icon) |
| `icon.png` (512)                                | `resources/`                                | window and dev dock icon    |
| `trayTemplate[@2x].png`, `tray-win[@2x].png`    | `resources/`                                | menu bar and system tray    |
| `installerSidebar.bmp`, `installerHeader.bmp`   | `build/`                                    | Windows NSIS installer      |
| `background[@2x].png`                           | `build/`                                    | macOS DMG window            |
| Lockups, symbol, `favicon.svg`                  | `src/renderer/src/assets/brand/`, `public/` | in-app brand mark, favicon  |
| GitHub, Open Graph, README, LinkedIn, X banners | `kit/social/`                               | repo and social profiles    |

Small sizes (64px and below) use the small-size cut. Not yet verified on real installers: DMG icon positions (about 150,190 and 390,190) and NSIS BMP rendering. electron-builder is not installed yet (slice 18).
