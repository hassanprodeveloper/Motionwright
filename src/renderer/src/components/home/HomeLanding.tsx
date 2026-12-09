import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { ChatComposer, ChatComposerInput } from '@astryxdesign/core/Chat'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton'
import type { DestinationId, Kind } from '@shared/generation'
import { destinationCards, kindToggles, startPlan } from '../../lib/landing-view'
import { LogoSymbol } from '../BrandMark'

type Props = {
  isBusy: boolean
  /** Create the generation (destination is locked from here on) and send the optional first message. */
  onStart: (destination: DestinationId, message: string | undefined) => void
  /** Open the full dialog (collection, design brief). */
  onMoreOptions: (kind: Kind) => void
}

/** Home start area after the ai-chat-landing template (MIT): greeting, composer, kind toggle, destination cards. */
export function HomeLanding({ isBusy, onStart, onMoreOptions }: Props) {
  const [kind, setKind] = useState<Kind>('video')
  const [destination, setDestination] = useState<DestinationId | null>(null)
  const [text, setText] = useState('')
  const plan = startPlan(destination, text)
  const go = () => plan && onStart(plan.destination, plan.message)

  return (
    <Stack
      gap={6}
      align="stretch"
      style={{ maxWidth: '45rem', marginInline: 'auto', width: '100%' }}
    >
      <Stack gap={1}>
        <Stack direction="horizontal" gap={2} vAlign="center">
          <LogoSymbol size={20} />
          <Text type="large" as="h2">
            Welcome back
          </Text>
        </Stack>
        <Text type="display-2" as="h1">
          What should we make?
        </Text>
      </Stack>
      <ChatComposer
        value={text}
        onChange={setText}
        onSubmit={go}
        isDisabled={isBusy}
        placeholder={
          destination
            ? 'Describe it (optional), then press Enter'
            : 'Pick a destination below first'
        }
        input={<ChatComposerInput style={{ minHeight: 84 }} />}
        footerActions={
          <Button label="More options" variant="ghost" onClick={() => onMoreOptions(kind)} />
        }
        sendActions={
          <Button
            label="Start"
            variant="primary"
            isDisabled={!plan}
            isLoading={isBusy}
            onClick={go}
          />
        }
      />
      <Stack gap={4} paddingInline={3}>
        <ToggleButtonGroup
          label="Kind"
          value={kind}
          size="lg"
          onChange={(v) => {
            if (!v || v === kind) return
            setKind(v as Kind)
            setDestination(null)
          }}
        >
          {kindToggles().map((k) => (
            <ToggleButton key={k.kind} value={k.kind} label={k.label} />
          ))}
        </ToggleButtonGroup>
        <Text type="supporting" size="sm">
          Where will it be published? This is fixed once you start.
        </Text>
        <Grid columns={{ minWidth: 220 }} gap={3}>
          {destinationCards(kind).map((d) => (
            <ClickableCard
              key={d.id}
              label={d.label}
              variant={destination === d.id ? 'orange' : 'default'}
              padding={3}
              onClick={() => setDestination(d.id)}
            >
              <Stack gap={0.5}>
                <Heading level={4}>{d.label}</Heading>
                <Text type="body" color="secondary" size="xsm">
                  {d.detail}
                </Text>
              </Stack>
            </ClickableCard>
          ))}
        </Grid>
      </Stack>
    </Stack>
  )
}
