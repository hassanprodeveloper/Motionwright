import { FontEntry } from '@shared/fonts'
import type { FontCategory, FontLicence } from '@shared/fonts'

/**
 * The curated catalogue: about 100 popular families from Fontsource (spec 048, task 7). The licence is the
 * one Fontsource states for the family; only OFL, Apache-2.0 and UFL are listed. More families can be added
 * here later: they use the same download path. The Fontsource id is the family name in kebab case.
 */
const names = (list: string): string[] => list.split(', ')

const SANS =
  'Inter, Poppins, Montserrat, Open Sans, Lato, Nunito, Nunito Sans, Raleway, Work Sans, DM Sans, Manrope, Rubik, Mulish, Source Sans 3, Barlow, Karla, Outfit, Plus Jakarta Sans, Figtree, Sora, Lexend, Urbanist, Jost, Cabin, Quicksand, Hind, Heebo, Fira Sans, IBM Plex Sans, Noto Sans, Public Sans, Albert Sans, Red Hat Display, Be Vietnam Pro, Archivo, Space Grotesk, Epilogue, Libre Franklin, Josefin Sans, Oswald'
const SERIF =
  'Playfair Display, Merriweather, Lora, PT Serif, Libre Baskerville, Crimson Text, EB Garamond, Cormorant Garamond, Source Serif 4, DM Serif Display, DM Serif Text, Noto Serif, Bitter, Spectral, Cardo, Domine, Vollkorn, Frank Ruhl Libre, Fraunces, Newsreader, Libre Caslon Text, IBM Plex Serif, Gelasio, Alegreya'
const DISPLAY =
  'Bebas Neue, Anton, Abril Fatface, Lobster, Righteous, Alfa Slab One, Archivo Black, Fredoka, Bungee, Passion One, Staatliches, Teko, Big Shoulders Display, Monoton, Unbounded, Syne, Rubik Mono One, Black Ops One'
const HAND =
  'Pacifico, Dancing Script, Caveat, Shadows Into Light, Great Vibes, Kalam, Indie Flower'
const MONO =
  'Source Code Pro, Fira Code, JetBrains Mono, IBM Plex Mono, Space Mono, DM Mono, Inconsolata'

const group = (
  list: string,
  category: FontCategory,
  licence: FontLicence = 'OFL-1.1',
): [string, FontCategory, FontLicence][] => names(list).map((f) => [f, category, licence])

const idOf = (family: string): string => family.toLowerCase().replace(/\s+/g, '-')

export const CATALOGUE: readonly FontEntry[] = [
  ...group(SANS, 'sans-serif'),
  ...group(SERIF, 'serif'),
  ...group(DISPLAY, 'display'),
  ...group(HAND, 'handwriting'),
  ...group(MONO, 'monospace'),
  ...group('Roboto, Roboto Condensed', 'sans-serif'),
  ...group('Roboto Slab', 'serif', 'Apache-2.0'),
  ...group('Permanent Marker, Satisfy', 'handwriting', 'Apache-2.0'),
  ...group('Roboto Mono', 'monospace'),
  ...group('Ubuntu, Ubuntu Condensed', 'sans-serif', 'UFL-1.0'),
  ...group('Ubuntu Mono', 'monospace', 'UFL-1.0'),
].map(([family, category, licence]) =>
  FontEntry.parse({ id: idOf(family), family, category, licence }),
)

/** The catalogue entry of a family name (case does not matter), if any. */
export const catalogueEntry = (family: string): FontEntry | undefined =>
  CATALOGUE.find((e) => e.family.toLowerCase() === family.trim().toLowerCase())
