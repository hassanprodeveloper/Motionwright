# Marketing site

The public page for Motionwright, served by GitHub Pages at
https://hassanprodeveloper.github.io/Motionwright/.

- `index.html` is the whole page: HTML, CSS and a small script, with the logo lockups inlined
  from `docs/brand/kit/lockup/`. The only outside request is Manrope from Google Fonts.
- `favicon.svg` is `docs/brand/kit/symbol/motionwright-symbol-small-color.svg`.
- `og-image.png` is `docs/brand/kit/social/og-image-1200x630.png`.

## Publish

Pages is set to deploy from GitHub Actions. After changes reach `main`, open the Actions tab,
pick **pages** and run it on `main`. It is manual on purpose, like the other workflows.

## Editing the copy

Every claim on the page comes from `README.md` and `docs/USER-GUIDE.md`. When they change
(requirements, download sizes, privacy, what the app makes), update the page to match. Never
add numbers, quotes or logos that are not real. The download button points at
`releases/latest`, so a new release needs no change here unless the version label in the hero
does.

## Design references

Brand rules come from `docs/brand/GUIDELINES.md` (Paper, Ink, Ember, Manrope). The page also
follows the rules of these open-source design skills; it uses their guidance only, not their code:

| Repo                                                                                            | Licence    | Used for                                                                 |
| ----------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------ |
| [nutlope/hallmark](https://github.com/nutlope/hallmark)                                         | MIT        | Floor rules: tokens only, no eyebrows, reduced motion, no invented facts |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable)                                     | Apache-2.0 | "Persuade" mode: one clear action per screen                             |
| [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills)                               | MIT        | One motion language and one animated moment (the hero mark)              |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT        | General UI checks                                                        |
