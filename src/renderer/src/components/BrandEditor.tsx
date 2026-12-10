import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from '@astryxdesign/core/Layout'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { BRAND_STEPS, stepHasProblem } from '../lib/brand-steps'
import { draftFromKit, emptyDraft, inputFromDraft, kitProblems } from '../lib/brand-view'
import type { KitDraft } from '../lib/brand-view'
import { plainReason } from '../lib/library-view'
import type { BrandApi } from '../lib/use-brand'
import { BrandAssets } from './BrandAssets'
import { BasicsFields, ColourFields, FontFields, VoiceFields } from './BrandFields'
import { BrandPreview } from './BrandPreview'
import { BrandStepRail } from './BrandStepRail'
import { PageHeader } from './PageHeader'

type Props = { initial?: BrandKit; api: BrandApi; onClose: () => void }

const RAIL = 280
const MEASURE = 560

/** Create or edit one kit in steps beside a live preview (Astryx form-wizard-vertical). Save says why it is disabled. */
export function BrandEditor({ initial, api, onClose }: Props) {
  const [kit, setKit] = useState<BrandKit | undefined>(initial)
  const [draft, setDraft] = useState<KitDraft>(initial ? draftFromKit(initial) : emptyDraft())
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [isSaved, setSaved] = useState(false)
  const hasRail = useMediaQuery('(min-width: 1000px)')
  const hasPreview = useMediaQuery('(min-width: 1320px)')
  const problems = kitProblems(draft)
  const flagged = stepHasProblem(draft)
  const isLast = step === BRAND_STEPS.length - 1
  const change = (patch: Partial<KitDraft>) => {
    setSaved(false)
    setDraft((d) => ({ ...d, ...patch }))
  }
  const save = async () => {
    setError('')
    try {
      const input = inputFromDraft(draft)
      setKit(kit ? await api.update(kit.id, input) : await api.create(input))
      setSaved(true)
    } catch (e) {
      setError(plainReason(e, 'Could not save the kit.'))
    }
  }
  const stepper = (isVertical: boolean) => (
    <BrandStepRail step={step} flagged={flagged} isVertical={isVertical} onStep={setStep} />
  )
  const preview = <BrandPreview draft={draft} kit={kit} />
  return (
    <Layout
      height="fill"
      padding={4}
      header={
        <LayoutHeader hasDivider>
          <VStack gap={4}>
            <PageHeader
              title={kit ? 'Edit brand kit' : 'New brand kit'}
              actions={<Button label="Back to brand kits" variant="ghost" onClick={onClose} />}
            />
            {!hasRail && stepper(false)}
          </VStack>
        </LayoutHeader>
      }
      start={hasRail ? <LayoutPanel width={RAIL}>{stepper(true)}</LayoutPanel> : undefined}
      end={
        hasPreview ? (
          <LayoutPanel width={360} role="complementary" label="Preview">
            {preview}
          </LayoutPanel>
        ) : undefined
      }
      content={
        <LayoutContent role="main">
          <VStack gap={6} width="100%" maxWidth={MEASURE}>
            <VStack gap={1}>
              <Heading level={2}>{BRAND_STEPS[step]?.label}</Heading>
              <Text color="secondary">{BRAND_STEPS[step]?.description}</Text>
            </VStack>
            {step === 0 && <BasicsFields draft={draft} styles={api.styles} onChange={change} />}
            {step === 1 && <ColourFields draft={draft} onChange={change} />}
            {step === 2 && <FontFields draft={draft} onChange={change} />}
            {step === 3 && <VoiceFields draft={draft} onChange={change} />}
            {step === 4 &&
              (kit ? (
                <BrandAssets kit={kit} api={api} onKit={setKit} />
              ) : (
                <Text type="supporting">Save the kit first, then add a logo and font files.</Text>
              ))}
            {!hasPreview && preview}
            {problems.map((p) => (
              <Text key={p} type="supporting">
                {p}
              </Text>
            ))}
            {error && <Text type="supporting">{error}</Text>}
          </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter hasDivider>
          <HStack gap={3} vAlign="center" width="100%">
            <Button
              label="Back"
              variant="secondary"
              isDisabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
            />
            <StackItem size="fill" />
            {isSaved && <Text type="supporting">Saved</Text>}
            <Button
              label={kit ? 'Save changes' : 'Save kit'}
              variant={isLast ? 'primary' : 'secondary'}
              isDisabled={problems.length > 0}
              onClick={() => void save()}
            />
            {!isLast && (
              <Button label="Continue" variant="primary" onClick={() => setStep((s) => s + 1)} />
            )}
          </HStack>
        </LayoutFooter>
      }
    />
  )
}
