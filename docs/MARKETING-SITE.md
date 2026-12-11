# Marketing site

The public page for Motionwright lives in `site/`. Its canonical address is
https://hassanprodeveloper.github.io/Motionwright/ (GitHub Pages). A copy may also be deployed
elsewhere (for example Vercel with Root Directory `site`); its canonical link still points at
GitHub Pages.

- `index.html` is the whole page: HTML, CSS and a small script, with the logo lockups inlined
  from `docs/brand/kit/lockup/`. The only outside request is Manrope from Google Fonts.
- Icons and `site.webmanifest` are copies from `docs/brand/kit/icons/`.
- `og-image.png` is `docs/brand/kit/social/og-image-1200x630.png`.
- `sitemap.xml` and `robots.txt` are for search engines (see SEO below).

This file lives in `docs/`, not `site/`, so it is not published as a page.

## Publish

Pages is set to deploy from GitHub Actions. After changes reach `main`, open the Actions tab,
pick **pages** and run it on `main`. It is manual on purpose, like the other workflows.

## Editing the copy

Every claim on the page comes from `README.md` and `docs/USER-GUIDE.md`. When they change
(requirements, download sizes, privacy, what the app makes), update the page to match. Never
add numbers, quotes or logos that are not real. The download button points at
`releases/latest`, so a new release needs no change here unless the version label in the hero
does.

## SEO

- `<title>` and the meta description carry the main search terms (free, open-source, motion
  graphics app, videos, Reels, thumbnails, logos, voiceovers, macOS, Windows). Keep the
  description at 160 characters or fewer.
- The canonical link, Open Graph and Twitter tags, `sitemap.xml` and `robots.txt` all use the
  canonical address above. If it changes (a custom domain), update every one of them.
- JSON-LD `SoftwareApplication` data in the head gives the version, price (free), systems,
  licence and download link. Update `softwareVersion` with each release. Never add ratings or
  review counts that do not exist.
- The FAQ section answers common searches in plain text, from the same facts as the page.
- On GitHub Pages the site sits under `/Motionwright/`, and crawlers only read `robots.txt` at a
  domain's root, so `site/robots.txt` only takes effect where the site is served at a root
  (such as Vercel). Submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- Bump `<lastmod>` in `sitemap.xml` when the page content changes.

## Design references

Brand rules come from `docs/brand/GUIDELINES.md` (Paper, Ink, Ember, Manrope). The page also
follows the rules of these open-source design skills; it uses their guidance only, not their code:

| Repo                                                                                            | Licence    | Used for                                                                 |
| ----------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------ |
| [nutlope/hallmark](https://github.com/nutlope/hallmark)                                         | MIT        | Floor rules: tokens only, no eyebrows, reduced motion, no invented facts |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable)                                     | Apache-2.0 | "Persuade" mode: one clear action per screen                             |
| [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills)                               | MIT        | One motion language and one animated moment (the hero mark)              |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT        | General UI checks                                                        |
