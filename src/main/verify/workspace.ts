import { copyFile, mkdir, stat } from 'node:fs/promises'
import { dirname, extname, join } from 'node:path'
import { z } from 'zod'
import { ElementRef } from '@shared/elements'
import { imageSize } from './image-size'
import { MAX_FILE_BYTES, checkInside, cleanPath, writeFilesInside } from './work-write'

export { MAX_CALL_BYTES, MAX_FILE_BYTES } from './work-write'

/**
 * The creative packs' working folders (spec 051): `<sessionDir>/work/<area>/<name>/`. Source files the agent
 * writes live here; rendered files are copied into outputs by the OutputStore. Nothing is written elsewhere.
 */
export const WorkArea = z.enum(['video', 'image', 'logo', 'brand'])
export type WorkArea = z.infer<typeof WorkArea>

/** Folder name the agent picks and reuses to edit, for example `launch-video`. */
export const WorkName = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lower-case words joined by hyphens, like launch-video.')
  .max(40)
export type WorkName = z.infer<typeof WorkName>

export const TEXT_EXTENSIONS = [
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.svg',
  '.txt',
  '.md',
] as const

/** One whole file the agent sends; it replaces the file on disk. */
export const FileWrite = z.object({
  path: z
    .string()
    .min(1)
    .max(200)
    .describe('Relative to the work folder, for example index.html or css/main.css.'),
  content: z.string().max(MAX_FILE_BYTES),
})
export type FileWrite = z.infer<typeof FileWrite>

export type WriteResult = { ok: true; written: string[] } | { ok: false; error: string }

export const workDir = (sessionDir: string, area: WorkArea, name: WorkName): string =>
  join(sessionDir, 'work', area, name)

/**
 * Writes whole files into `root` and nowhere else. Validates every path first, so a refused call writes
 * nothing: no absolute paths, `..`, backslashes, NUL, links (file or parent) leading out, or other extensions.
 * Ports `src/main/agent/write-files.ts`.
 */
export const writeWorkFiles = (
  root: string,
  files: readonly FileWrite[],
  extensions: readonly string[] = TEXT_EXTENSIONS,
): Promise<WriteResult> => writeFilesInside(root, files, extensions)

const IMAGE_FILE = /\.(png|jpe?g|webp|gif|svg)$/
const FONT_FILE = /\.(ttf|otf|woff2)$/
const ASSET_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.svg',
  '.ttf',
  '.otf',
  '.woff2',
]

/**
 * A library element (user image, logo or font, usually an @-mention) to copy into a work folder's assets/.
 * Fonts are placed for CSS @font-face; `as` must match the kind (image name for image/logo, font for font).
 * Without `as` the tools use `defaultAssetName(element)`: slug of the name + the file's extension
 * ("Inter Display" + inter.woff2 → inter-display.woff2).
 */
export const PlacedElement = z
  .strictObject({
    ref: ElementRef.refine(
      (r) => r.kind === 'image' || r.kind === 'logo' || r.kind === 'font',
      'Only image, logo and font elements can be placed.',
    ),
    as: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]*\.[a-z0-9]+$/, 'A file name like photo.png or heading.woff2')
      .optional()
      .describe(
        'File name under assets/; defaults to the element name slugified plus its file extension.',
      ),
  })
  .refine(
    (p) => !p.as || (p.ref.kind === 'font' ? FONT_FILE : IMAGE_FILE).test(p.as),
    'Use .ttf, .otf or .woff2 for fonts and .png, .jpg, .webp, .gif or .svg for images and logos.',
  )
export type PlacedElement = z.infer<typeof PlacedElement>

/**
 * Copies a library element's file into `<root>/assets/<as>` (same path rules as writeWorkFiles) and returns
 * the relative path and pixel size (images only; fonts have none), for `<img src>`, CSS url() or @font-face.
 */
export async function placeElementFile(
  root: string,
  source: string,
  as: string,
): Promise<
  { ok: true; path: string; width?: number; height?: number } | { ok: false; error: string }
> {
  const c = cleanPath(`assets/${as}`, ASSET_EXTENSIONS)
  if ('error' in c || !c.path.startsWith('assets/') || c.path.split('/').length !== 2)
    return {
      ok: false,
      error: `The asset name ${JSON.stringify(as)} must be a plain file name like photo.png.`,
    }
  const found = await stat(source).catch(() => undefined)
  if (!found?.isFile()) return { ok: false, error: `The element's file is missing: ${source}` }
  const refused = await checkInside(root, c.path)
  if (refused) return { ok: false, error: refused }
  const target = join(root, c.path)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(source, target)
  if (FONT_FILE.test(c.path)) return { ok: true, path: c.path }
  const size = await imageSize(target).catch(() => undefined)
  return { ok: true, path: c.path, ...(size ?? {}) }
}

/** Default `assets/` name of a placed element: slug of its name plus its file's extension, lower case. */
export function defaultAssetName(element: { name: string; file: string }): string {
  const slug = element.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'asset'}${extname(element.file).toLowerCase()}`
}
