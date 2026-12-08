import logoUrl from '../assets/brand/motionwright-horizontal-color.svg'

/** Horizontal lockup for the side nav. Height follows the design-system element size. */
export function BrandMark() {
  return <img src={logoUrl} alt="Motionwright" style={{ height: 'var(--size-element-md)' }} />
}
