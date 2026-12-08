import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandAssetRole, BrandKit } from '@shared/brand'
import { plainReason } from '../lib/library-view'
import type { BrandApi } from '../lib/use-brand'
import { BrandLogo } from './BrandVisuals'

type Props = { kit: BrandKit; api: BrandApi; onKit: (kit: BrandKit) => void }

const ROWS: { role: BrandAssetRole; label: string; add: string }[] = [
  { role: 'logo', label: 'Logo', add: 'Upload logo' },
  { role: 'heading-font', label: 'Heading font file', add: 'Upload heading font' },
  { role: 'body-font', label: 'Body font file', add: 'Upload body font' },
]

const fileOf = (kit: BrandKit, role: BrandAssetRole): string | undefined =>
  role === 'logo' ? kit.logo?.file : kit.fonts[role === 'heading-font' ? 'heading' : 'body'].asset

/** Upload, replace and remove the logo and the two font files. The files are copied into the kit. */
export function BrandAssets({ kit, api, onKit }: Props) {
  const [error, setError] = useState('')
  const run = async (work: () => Promise<BrandKit | null>) => {
    setError('')
    try {
      const next = await work()
      if (next) onKit(next)
    } catch (e) {
      setError(plainReason(e, 'Could not change the file.'))
    }
  }
  return (
    <Stack gap={3}>
      <Heading level={3}>Logo and fonts</Heading>
      <Text type="supporting">
        Use fonts you have the right to use. Files stay on this computer and are copied into the
        kit.
      </Text>
      {ROWS.map(({ role, label, add }) => {
        const file = fileOf(kit, role)
        return (
          <Stack key={role} direction="horizontal" gap={2}>
            <Text>{label}</Text>
            {role === 'logo' && file && (
              <BrandLogo id={kit.id} version={kit.updatedAt} label="Logo" size={4} />
            )}
            <Text type="supporting">{file ?? 'None'}</Text>
            <Button
              label={file ? 'Replace' : add}
              size="sm"
              onClick={() => void run(() => api.importAsset(kit.id, role))}
            />
            {file && (
              <Button
                label="Remove"
                size="sm"
                variant="ghost"
                onClick={() => void run(() => api.clearAsset(kit.id, role))}
              />
            )}
          </Stack>
        )
      })}
      {error && <Text type="supporting">{error}</Text>}
    </Stack>
  )
}
