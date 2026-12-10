import { Icon } from '@astryxdesign/core/Icon'
import { Step, Stepper } from '@astryxdesign/core/Stepper'
import { BRAND_STEPS } from '../lib/brand-steps'

type Props = {
  step: number
  flagged: readonly boolean[]
  /** Vertical rail with a sentence per step, or the compact horizontal row for narrow windows. */
  isVertical: boolean
  onStep: (index: number) => void
}

/** The steps of the kit editor; a step holding a value Save would refuse shows a warning. */
export function BrandStepRail({ step, flagged, isVertical, onStep }: Props) {
  return (
    <Stepper
      activeStep={step}
      orientation={isVertical ? 'vertical' : 'horizontal'}
      onStepClick={onStep}
      label="Brand kit steps"
    >
      {BRAND_STEPS.map((s, i) => (
        <Step
          key={s.label}
          step={i}
          label={s.label}
          description={isVertical ? s.description : undefined}
          status={flagged[i] ? 'error' : undefined}
          indicator={flagged[i] ? <Icon icon="warning" size="sm" /> : 'number'}
        />
      ))}
    </Stepper>
  )
}
