import { randomUUID } from 'node:crypto'
import { BrandKit } from '@shared/brand-kit'
import type { BrandKitDraft } from '@shared/brand-kit'
import type { LayoutBox } from '@shared/verify'

export const draftKit = (over: Partial<BrandKitDraft> = {}): BrandKitDraft => ({
  name: 'Acme',
  palette: [
    { role: 'primary', hex: '#c2410c' },
    { role: 'accent', hex: '#f59e0b' },
    { role: 'background', hex: '#0b0b0f' },
    { role: 'text', hex: '#fafafa' },
  ],
  fonts: {
    heading: { family: 'Poppins', weights: [700] },
    body: { family: 'Inter', weights: [400, 700] },
  },
  tone: 'warm, direct',
  rules: { do: ['Headlines in sentence case'], dont: ['No emoji icons'] },
  ...over,
})

export const savedKit = (over: Partial<BrandKitDraft> = {}): BrandKit =>
  BrandKit.parse({
    ...draftKit(over),
    id: randomUUID(),
    version: 1,
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
  })

/** A text box measured in the browser; override what the test is about. */
export const textBox = (over: Partial<LayoutBox> = {}): LayoutBox => ({
  selector: 'h1',
  role: 'text',
  text: 'Big headline',
  page: 0,
  rect: { x: 100, y: 100, width: 600, height: 120 },
  client: { width: 600, height: 120 },
  scroll: { width: 600, height: 120 },
  color: 'rgb(250, 250, 250)',
  background: 'rgb(11, 11, 15)',
  fontSize: 72,
  fontWeight: 700,
  fontFamily: 'Poppins, sans-serif',
  ...over,
})
