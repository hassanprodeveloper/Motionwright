import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'

/** One line per refused file, with a Dismiss button. Renders nothing when there are none. */
export function MediaProblems({
  problems,
  onDismiss,
}: {
  problems: readonly string[]
  onDismiss: () => void
}) {
  if (problems.length === 0) return null
  return (
    <div role="alert" style={{ color: 'var(--color-text-error)' }}>
      {problems.map((p) => (
        <Text key={p} size="sm" color="inherit">
          {p}
        </Text>
      ))}
      <Button label="Dismiss" size="sm" variant="ghost" onClick={onDismiss} />
    </div>
  )
}
