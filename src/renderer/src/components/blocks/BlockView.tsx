import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock, UserMessage } from '@shared/blocks'
import { CardShell } from './CardShell'
import { ChoicesBlock } from './ChoicesBlock'
import { FormBlock } from './FormBlock'
import { LogoConceptsBlock } from './LogoConceptsBlock'
import type { LogoPick } from './LogoConceptsBlock'
import { PaletteOptionsBlock } from './PaletteOptionsBlock'
import { PlanBlock } from './PlanBlock'
import { ProgressBlock } from './ProgressBlock'
import { QuestionsBlock } from './QuestionsBlock'
import { ResearchBlock } from './ResearchBlock'
import { ResultBlock } from './ResultBlock'
import { StepCalls } from './StepCalls'
import { VoiceoverBlock } from './VoiceoverBlock'

export type BlockHandlers = {
  generationId: string
  currentVersionId?: string
  send: (message: UserMessage) => void
  retry: () => void
  cancelRender: () => void
  cancelVoiceover: () => void
  retryRender: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
  /** Turns web research off for this generation (the notice button). */
  onTurnOffResearch: () => void
  /** Opens the preview on a version (the artifact card). */
  onOpenArtifact?: (versionId: string) => void
  /** Brand kit session only: the chosen logo and how to choose one (spec 048). */
  logo?: LogoPick
}
type Props = BlockHandlers & { block: MessageBlock }

export function BlockView({
  block,
  generationId,
  currentVersionId,
  send,
  retry,
  cancelRender,
  cancelVoiceover,
  retryRender,
  onNavigate,
  onTurnOffResearch,
  logo,
}: Props) {
  switch (block.type) {
    case 'text':
      return null // drawn by TurnView as a bubble
    case 'form':
      return (
        <FormBlock
          block={block}
          onSubmit={(values) => send({ kind: 'form', formId: block.id, values })}
        />
      )
    case 'choices':
      return (
        <ChoicesBlock
          block={block}
          onChoose={(selected) => send({ kind: 'choice', choicesId: block.id, selected })}
        />
      )
    case 'questions':
      return <QuestionsBlock block={block} />
    case 'plan':
      return (
        <PlanBlock
          block={block}
          onDecide={(decision, note) =>
            send({ kind: 'plan-decision', planId: block.id, decision, note })
          }
        />
      )
    case 'progress':
      return <ProgressBlock block={block} onCancel={cancelRender} onRetry={retryRender} />
    case 'voiceover':
      return <VoiceoverBlock block={block} onCancel={cancelVoiceover} />
    case 'result':
      return (
        <ResultBlock
          block={block}
          generationId={generationId}
          currentVersionId={currentVersionId}
          onDecide={(decision, note) =>
            send({ kind: 'result-decision', resultId: block.id, decision, note })
          }
        />
      )
    case 'logo-concepts':
      return <LogoConceptsBlock block={block} pick={logo} />
    case 'palette-options':
      return (
        <PaletteOptionsBlock
          block={block}
          onUse={(paletteId) => send({ kind: 'palette', optionsId: block.id, paletteId })}
        />
      )
    case 'research':
      return (
        <ResearchBlock block={block} generationId={generationId} onTurnOff={onTurnOffResearch} />
      )
    case 'thinking':
    case 'tool-call':
      return <StepCalls steps={[block]} generationId={generationId} />
    case 'turn':
      return null // read by the turn row ("Worked for")
    case 'version-note':
      return (
        <CardShell eyebrow="Version" tone="muted">
          <Text type="supporting">{block.text}</Text>
        </CardShell>
      )
    case 'navigation':
      return (
        <CardShell
          eyebrow="Library"
          actions={
            <Button
              label={block.label}
              variant="primary"
              onClick={() => onNavigate(block.target)}
            />
          }
        />
      )
    case 'error':
      return (
        <CardShell
          eyebrow="Something went wrong"
          tone="red"
          actions={
            block.canRetry ? <Button label="Retry" variant="primary" onClick={retry} /> : undefined
          }
        >
          <Text>{block.message}</Text>
        </CardShell>
      )
  }
}
