import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import type { BrandKit } from '@shared/brand'
import { fontFaceCss, fontFamilyCss, previewStyle, voiceUnavailable } from '../lib/brand-view'
import type { KitDraft } from '../lib/brand-view'
import { useVoices } from '../lib/use-voices'
import { describeVoiceSetting } from '../lib/voices-view'
import { BrandLogo, useAssetUrl } from './BrandVisuals'

type Props = {
  draft: KitDraft
  kit?: BrandKit
  /** Extra @font-face rules, for fonts added in a brand chat that are not in a kit yet. */
  extraCss?: string
}

/** What the kit looks like: name, heading and body sample in the chosen fonts and colours, and the logo. */
export function BrandPreview({ draft, kit, extraCss }: Props) {
  const voices = useVoices()
  const version = kit?.updatedAt ?? ''
  const headingUrl = useAssetUrl(
    kit?.fonts.heading.asset ? kit.id : undefined,
    'heading-font',
    version,
  )
  const bodyUrl = useAssetUrl(kit?.fonts.body.asset ? kit.id : undefined, 'body-font', version)
  const css = [
    headingUrl && fontFaceCss(draft.headingFamily, headingUrl),
    bodyUrl && fontFaceCss(draft.bodyFamily, bodyUrl),
    extraCss,
  ]
    .filter(Boolean)
    .join('\n')
  return (
    <Card padding={0}>
      {css && <style>{css}</style>}
      <div
        data-testid="brand-preview"
        style={{ ...previewStyle(draft), padding: 'var(--spacing-6)' }}
      >
        <Stack gap={3}>
          {kit?.logo && (
            <BrandLogo id={kit.id} version={version} label={`${draft.name} logo`} size={6} />
          )}
          <div
            style={{
              color: draft.accent,
              fontFamily: fontFamilyCss(draft.headingFamily),
              fontSize: 'var(--text-heading-2-size)',
              fontWeight: 'var(--font-weight-semibold)',
            }}
          >
            {draft.name.trim() || 'Your brand'}
          </div>
          <div
            style={{
              fontFamily: fontFamilyCss(draft.bodyFamily),
              fontSize: 'var(--text-body-size)',
            }}
          >
            Body text looks like this. {draft.tone || 'Your tone of voice shows here.'}
          </div>
          {voiceUnavailable(draft) && (
            <div data-testid="brand-preview-voice" style={{ fontSize: 'var(--text-body-size)' }}>
              Voice no longer available
            </div>
          )}
          {draft.voiceId && (
            <div data-testid="brand-preview-voice" style={{ fontSize: 'var(--text-body-size)' }}>
              {describeVoiceSetting(draft.voiceId, voices.data.uploads)}
            </div>
          )}
        </Stack>
      </div>
    </Card>
  )
}
