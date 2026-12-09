import type { Question } from '@shared/questions'

type Props = {
  questions: readonly Question[]
  step: number
  isAnswered: (index: number) => boolean
  isDisabled: boolean
  onGo: (index: number) => void
}

const dot = (current: boolean, answered: boolean) =>
  ({
    width: current ? 'var(--spacing-6)' : 'var(--spacing-2)',
    height: 'var(--spacing-2)',
    padding: 0,
    cursor: 'pointer',
    borderRadius: 'var(--radius-element)',
    border: '1px solid var(--color-accent)',
    background: answered || current ? 'var(--color-accent)' : 'transparent',
    opacity: current || answered ? 1 : 0.5,
  }) as const

/** The progress dots of the stepper; each one jumps to its question, so answered steps stay editable. */
export function StepDots({ questions, step, isAnswered, isDisabled, onGo }: Props) {
  return (
    <nav
      aria-label="Questions"
      style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}
    >
      {questions.map((q, i) => (
        <button
          key={q.id}
          type="button"
          disabled={isDisabled}
          aria-label={`Question ${i + 1}: ${q.header}${isAnswered(i) ? ' (answered)' : ''}`}
          aria-current={i === step ? 'step' : undefined}
          style={dot(i === step, isAnswered(i))}
          onClick={() => onGo(i)}
        />
      ))}
    </nav>
  )
}
