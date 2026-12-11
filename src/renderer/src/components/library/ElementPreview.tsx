import type { ReactElement } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { Thumbnail } from '@astryxdesign/core/Thumbnail'
import type { ElementView } from '@shared/assets/library'

const media = { width: '100%', borderRadius: 'var(--radius-md)' }

/** The face of an element card: image/logo thumbnail, a font sample in that font, an audio player, a video poster. */
export function ElementPreview({ element }: { element: ElementView }): ReactElement {
  switch (element.kind) {
    case 'image':
    case 'logo':
      return <Thumbnail src={element.url} alt={element.name} label={element.name} />
    case 'font': {
      const family = `mw-element-${element.id}`
      return (
        <div style={{ fontFamily: `"${family}", sans-serif` }}>
          <style>{`@font-face { font-family: "${family}"; src: url("${element.url}"); }`}</style>
          <Heading level={3}>Aa Bb Cc 123</Heading>
        </div>
      )
    }
    case 'voice':
    case 'music':
      return <audio src={element.url} controls preload="none" style={media} />
    case 'video':
      return <video src={element.url} controls preload="metadata" muted style={media} />
  }
}
