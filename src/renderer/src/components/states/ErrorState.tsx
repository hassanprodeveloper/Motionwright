import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'

type Props = {
  title?: string
  message: string
  onRetry?: () => void
}

/** A failed load or action. Always offers Retry when the caller can repeat it. */
export function ErrorState({ title = 'Could not load this', message, onRetry }: Props) {
  return (
    <Banner
      status="error"
      title={title}
      description={message}
      endContent={onRetry && <Button label="Retry" onClick={onRetry} />}
    />
  )
}
