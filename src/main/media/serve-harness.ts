import { todo } from '../assets/pending'

/**
 * Extensions the `app-media` protocol may serve for W7 files (ADR 0024).
 * Never `.json`, `.ndjson`, `.html` or `.pdf` (PDFs leave only through export).
 */
export const OUTPUT_EXTENSIONS = [
  '.mp4',
  '.webm',
  '.png',
  '.jpg',
  '.webp',
  '.svg',
  '.wav',
  '.mp3',
  '.m4a',
]
export const ELEMENT_EXTENSIONS = [
  ...['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'],
  ...['.ttf', '.otf', '.woff2'],
  ...['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.mp4', '.mov', '.webm'],
]
export const ATTACHMENT_EXTENSIONS = ['.png', '.jpg', '.webp', '.gif']

/**
 * Maps a W7 `app-media://` URL to a real file, or undefined (the handler answers a bare 404):
 * - `output/<sid>/<oid>/v<n>/<file…>` under `<data>/sessions/<sid>/outputs/<oid>/v<n>/`
 * - `element/<id>/<file>` (one plain name) under `<data>/library/<kind>/<id>/`, not `element.json`
 * - `attachment/<sid>/<file>` (one plain name) under `<data>/sessions/<sid>/attachments/`
 * Ids must be UUIDs. Rejects `..`, `.`, empty segments, encoded separators, NUL, other extensions and any
 * real path (symlinks resolved) outside the jail folder. Wired into `serve.ts` in Phase 1 (ADR 0024).
 */
export const resolveW7File = (dataDir: string, url: URL): Promise<string | undefined> =>
  todo('resolveW7File', dataDir, url)

/** Content type by extension for the files above, or undefined. Fonts get `font/*`, svg `image/svg+xml`. */
export const w7TypeOf = (file: string): string | undefined => todo('w7TypeOf', file)
