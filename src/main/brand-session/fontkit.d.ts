/** The few parts of fontkit (MIT) that Motionwright reads. fontkit 3 ships no types. */
declare module 'fontkit' {
  export type Font = {
    familyName: string | null
    variationAxes: Record<string, unknown>
    post?: { isFixedPitch?: number }
    'OS/2'?: { panose?: number[]; sFamilyClass?: number }
  }
  /** Throws when the bytes are not a font. A collection (ttc) comes back as an object without `familyName`. */
  export function create(data: Uint8Array): Font
}
