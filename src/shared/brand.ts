import { z } from 'zod'
import { VoiceSetting } from './library'
import { migrateKitVoice } from './removed-voice'

export const MAX_BRAND_KITS = 50
export const MAX_ASSET_BYTES = 5 * 1024 * 1024
export const LOGO_EXTENSIONS = ['png', 'jpg', 'webp', 'svg'] as const
export const FONT_EXTENSIONS = ['ttf', 'otf', 'woff2'] as const

export const HexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #1a2b3c')
export const BrandName = z.string().trim().min(1).max(60)
const Family = z.string().trim().min(1).max(60)

export const BrandAssetRole = z.enum(['logo', 'heading-font', 'body-font'])
export type BrandAssetRole = z.infer<typeof BrandAssetRole>

export const BrandColors = z.object({
  primary: HexColor,
  secondary: HexColor,
  accent: HexColor,
  background: HexColor,
  text: HexColor,
})
export type BrandColors = z.infer<typeof BrandColors>

/** A font is a family name; `asset` is the uploaded file inside the kit's `assets/` folder, if any. */
export const BrandFont = z.object({ family: Family, asset: z.string().min(1).optional() })
export type BrandFont = z.infer<typeof BrandFont>

export const BrandLogo = z.object({
  file: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})

export const BrandVoice = z.object({ id: VoiceSetting.unwrap(), speed: z.number().min(0.5).max(2) })

/** What the user edits. Files are added through `brand:importAsset`, never in this object. */
export const BrandKitInput = z.object({
  name: BrandName,
  colors: BrandColors,
  fonts: z.object({
    heading: BrandFont.pick({ family: true }),
    body: BrandFont.pick({ family: true }),
  }),
  style: z.string().nullable(),
  voice: BrandVoice.nullable(),
  tone: z.string().max(200),
})
export type BrandKitInput = z.infer<typeof BrandKitInput>

const BrandKitShape = BrandKitInput.extend({
  id: z.uuid(),
  fonts: z.object({ heading: BrandFont, body: BrandFont }),
  logo: BrandLogo.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  /** An old preset voice id this kit named (spec 038): the UI says "Voice no longer available" until one is chosen. */
  removedVoice: z.string().optional(),
})
/** Reading maps a removed preset voice to none plus `removedVoice`. */
export const BrandKit = z.preprocess(migrateKitVoice, BrandKitShape)
export type BrandKit = z.infer<typeof BrandKit>

export const BrandRef = z.object({ id: z.uuid() })
export const BrandAssetRef = BrandRef.extend({ role: BrandAssetRole })
export const BrandUsage = z.object({
  titles: z.array(z.string()),
  /** Names of the collections that use the kit (spec 015). */
  collections: z.array(z.string()).default([]),
})
export type BrandUsage = z.infer<typeof BrandUsage>

/** The five colours as a strip, in the order the editor shows them. */
export const colorList = (c: BrandColors): string[] => [
  c.primary,
  c.secondary,
  c.accent,
  c.background,
  c.text,
]
