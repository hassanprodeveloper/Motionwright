import { useEffect, useState } from 'react'
import type { BrandAssetRole, BrandColors } from '@shared/brand'
import { colorList } from '@shared/brand'
import { invoke } from '../lib/ipc'

/** The five colours as a strip of chips, drawn by the app. */
export function ColorStrip({ colors }: { colors: BrandColors }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignSelf: 'flex-start',
        overflow: 'hidden',
        borderRadius: 'var(--radius-element)',
        border: 'var(--border-width) solid var(--color-border)',
      }}
    >
      {colorList(colors).map((color, i) => (
        <span
          key={i}
          style={{ width: 'var(--spacing-6)', height: 'var(--spacing-6)', background: color }}
        />
      ))}
    </span>
  )
}

/** The uploaded file of a kit as a URL the window may load (ADR 0016 amendment); null while there is none. */
export function useAssetUrl(id: string | undefined, role: BrandAssetRole, version: string) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let isCurrent = true
    if (!id) return
    void invoke('brand:assetUrl', { id, role }).then((u) => {
      if (isCurrent) setUrl(u)
    })
    return () => {
      isCurrent = false
    }
  }, [id, role, version])
  return id ? url : null
}

/** The kit's logo, through an img tag only (an svg never runs code that way). */
export function BrandLogo({
  id,
  version,
  label,
  size = 8,
}: {
  id: string
  version: string
  label: string
  size?: number
}) {
  const url = useAssetUrl(id, 'logo', version)
  if (!url) return null
  return (
    <img
      src={url}
      alt={label}
      style={{
        maxWidth: `calc(var(--spacing-${String(size)}) * 4)`,
        maxHeight: `calc(var(--spacing-${String(size)}) * 2)`,
        objectFit: 'contain',
      }}
    />
  )
}
