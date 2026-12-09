import { AppModal } from './AppModal'
import type { AttachmentView } from './AttachmentThumbs'

type Props = { image?: AttachmentView; onClose: () => void }

/** A sent or library image shown large; closes with the dialog's own controls. */
export function ImageLightbox({ image, onClose }: Props) {
  return (
    <AppModal
      isOpen={image !== undefined}
      onClose={onClose}
      title={image?.name ?? ''}
      width="min(60rem, 94vw)"
    >
      {image && (
        <img
          src={image.full ?? image.src}
          alt={image.name}
          style={{
            display: 'block',
            maxWidth: '100%',
            maxHeight: 'calc(100dvh - 12rem)',
            margin: '0 auto',
            objectFit: 'contain',
          }}
        />
      )}
    </AppModal>
  )
}
